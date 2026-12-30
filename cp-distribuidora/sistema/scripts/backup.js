// Backup na hora, primeiro acesso e restauração. Roda no servidor da loja, com o sistema PARADO para restaurar.
//   node scripts/backup.js agora                 → faz um backup agora em backup/
//   node scripts/backup.js primeiro-acesso       → cria o banco e mostra a senha do admin (só na instalação)
//   node scripts/backup.js restaurar <arquivo>   → volta o banco para o backup escolhido
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { abrirBanco } from '../banco.js';
import { instalar } from '../public/core/instalar.js';
import { fazerBackup, lerBackup, restaurar } from '../backup.js';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..'); const [cmd, arq] = process.argv.slice(2);
const db = await abrirBanco(process.env.DATABASE_URL, join(raiz, 'dados'));
if (cmd === 'primeiro-acesso') {
  const prod = join(raiz, 'public', 'dados', 'produtos.json'); const senha = [...crypto.getRandomValues(new Uint8Array(9))].map((b) => (b % 36).toString(36)).join('') + '7';
  if (await instalar(db, { produtos: existsSync(prod) ? JSON.parse(readFileSync(prod, 'utf8')) : null, senha, passo: console.log })) console.log(`\nPRIMEIRO ACESSO: usuário admin, senha ${senha}\nAnote e troque ao entrar (Sistema › Configurações › Trocar senha).\n`);
  else console.log('O banco já existe. Nada foi mudado.');
} else if (cmd === 'agora') console.log('Backup feito:', await fazerBackup(db, process.env.BACKUP_PASTA || join(raiz, 'backup'), process.env.BACKUP_COPIA || '', process.env.BACKUP_SENHA || ''));
else if (cmd === 'restaurar' && arq) { const o = lerBackup(arq, process.env.BACKUP_SENHA || ''); await instalar(db, {}); await restaurar(db, o); console.log(`Banco restaurado do backup de ${o.quando}.`); }
else console.log('Use: node scripts/backup.js agora | primeiro-acesso | restaurar <arquivo>');
await db.fechar();
