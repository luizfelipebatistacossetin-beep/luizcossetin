# Emissão de nota de verdade (NF-e e NFC-e): como escolher o emissor e testar

## Como funciona
O sistema monta a nota (cliente, itens, CFOP, CST, totais). Quem **assina com o certificado e manda para a SEFAZ-PA** é um
serviço de emissão (API). Ele devolve a nota autorizada: chave, protocolo, XML e DANFE. Hoje o sistema faz isso **simulado**
(as notas saem com protocolo SIMULADO e "sem valor fiscal").

## Opções (todas cobram por mês ou por nota; comparar no dia)
| Serviço | Observação |
|---|---|
| Focus NFe | Muito usado, boa documentação, NF-e e NFC-e. |
| Nuvem Fiscal | Plano grátis para teste, preço por nota baixo. |
| PlugNotas (TecnoSpeed) | Grande, suporte em português. |
| NFE.io | Forte em NFS-e; NF-e também. |

O que olhar: preço com o volume da CP (notas por mês), se tem **ambiente de homologação grátis**, NFC-e no Pará, e suporte.

## Passo a passo do teste (homologação = ambiente de teste da SEFAZ, sem valor fiscal)
1. **Quem cria a conta é a loja** (Wender ou Luiz), no site do emissor escolhido, com o CNPJ da CP. Nós não criamos conta nem digitamos senha.
2. No painel do emissor, cadastrar a empresa e **subir o certificado A1** (.pfx) com a senha. Fica guardado lá, não no nosso sistema.
3. Para NFC-e: cadastrar o **CSC** (código de segurança do contribuinte) de homologação, que se pega no site da SEFAZ-PA.
4. O painel gera um **token de API de homologação**. Esse token vai só no `config.cmd` do servidor da loja (nunca no WhatsApp ou GitHub).
5. Aí ligamos o emissor no sistema e testamos: emitir, consultar, cancelar, carta de correção, inutilizar número.
6. A contadora confere 3 ou 4 notas de teste (CFOP, CST, texto do crédito do Simples).
7. Deu tudo certo: trocar para o **token de produção** e acertar a próxima numeração com a do Noturno.

## O que já está pronto no sistema
- Cálculo da nota, CFOP/CST por produto, MVA por NCM, texto do crédito do Simples (LC 123, art. 23).
- DANFE A4 e cupom NFC-e 80mm (hoje com a marca "sem valor fiscal").
- Guarda de todos os XMLs e o pacote mensal para a contadora.
- Falta só a ligação com o emissor escolhido (depende da conta de teste).
