# Emissão de nota de verdade (NF-e e NFC-e)

## Como funciona
O sistema faz **igual ao Noturno**: monta a nota, assina com o certificado A1 da loja e manda **direto para a SEFAZ**.
Não tem emissor pago no meio, nem mensalidade. O certificado e a senha ficam só no servidor da loja.

Sem certificado instalado (é o caso da prévia), a nota é **simulada** e sai "SEM VALOR FISCAL".

| Situação da nota | O que quer dizer |
|---|---|
| EM ABERTO | Ainda não foi, ou a SEFAZ recusou. O motivo aparece em "Resposta da SEFAZ". Corrigir e enviar de novo: o número é o mesmo. |
| ENVIADO | Autorizada. Vale. |
| CONTINGENCIA | Só NFC-e. Saiu sem internet: pode imprimir e entregar. O sistema envia sozinho, tentando a cada minuto. |
| PROCESSANDO | A nota foi, mas a resposta não voltou. O sistema confere sozinho. Dá para clicar em **Consultar**. |
| CANCELADO | Cancelada na SEFAZ. |
| INUTILIZADO | Número que não foi usado e foi avisado para a SEFAZ. |

- **Cancelar:** a SEFAZ dá 30 minutos para NFC-e e 24 horas para NF-e. Passou disso: **Estornar**, que cria a NF-e de devolução.
- **Corrigir:** carta de correção, só na NF-e. Não serve para mudar valor, imposto nem cliente.
- **NF-e não tem contingência:** sem internet, ela espera. Só a NFC-e sai na hora.

## O que precisa
1. **Certificado A1** (arquivo .pfx) e a senha. O atual vale até 27/03/2027.
2. **CSC da NFC-e** (código e número), do site da SEFAZ-PA. Homologação e produção têm CSC diferentes.
3. **CNPJ e contato da Next Level**, para o campo "responsável técnico" da nota.
4. A CP estar liberada na SEFAZ-PA para emitir em **homologação**: feito, a contadora liberou NF-e e NFC-e (23/12/2026).

## Instalar (no servidor da loja)
1. Copiar o .pfx para `C:\SistemaCP\certs\`. Essa pasta não vai para o GitHub.
2. Abrir `C:\SistemaCP\config.cmd` e preencher `NFE_CERTIFICADO`. A **senha quem digita é a loja**. Se ela tiver `%`, escrever `%%`.
3. Deixar `NFE_AMBIENTE=teste`. Reiniciar o sistema.
4. No sistema: Vendas › Certificado › **Testar a SEFAZ**. Tem que responder "Serviço em Operação" nos dois.

## Testar (homologação, sem valor fiscal)
Emitir, imprimir e ler o QR Code, cancelar, fazer carta de correção, inutilizar e tirar o cabo da internet para ver a contingência.
As notas de teste têm numeração separada e não entram nos relatórios nem no pacote da contadora. Ela confere 3 ou 4 delas.

## Ligar de verdade (no dia da troca)
1. **Parar de emitir no Noturno.** Os dois não podem emitir juntos na mesma série: o número repete e a SEFAZ recusa.
2. Colocar o próximo número da NF-e e da NFC-e em Configurações › Fiscal (o último do Noturno + 1).
3. Trocar o CSC pelo de produção e pôr `NFE_AMBIENTE=producao`. Reiniciar.
4. Emitir a primeira nota de uma venda real e consultar a chave no site da SEFAZ.

## O que já foi testado e o que falta
- As notas reais guardadas da loja foram refeitas no PC: 772 de 773 passaram no esquema oficial da SEFAZ, com a mesma chave e o mesmo QR Code. A que não passou tem um povoado no lugar do município, e o sistema avisa.
- Envio, recusa, contingência, resposta perdida, cancelamento, carta de correção e inutilização: testados com uma SEFAZ **de mentira**.
- **Falta:** a SEFAZ de verdade autorizar uma nota. Só dá com o certificado da loja.

## Respostas da contadora (23/12/2026)
- **PIS/COFINS:** autopeça monofásica sai com CST 04. O sistema reconhece pelo NCM (Lei 10.485/2002, anexo I) ou pela caixa "PIS/Cofins monofásico" do produto. O resto (limpeza, cera, pano, escova, para revenda) sai com 49, confirmado pela contadora.
- **CFOP com ST:** 5405, na NF-e e na NFC-e.
- **Valor aproximado dos tributos (Lei 12.741):** sai na nota e no cupom, na venda para quem consome. Os percentuais ficam em Configurações › Fiscal.
- **IBS/CBS:** a resposta foi 0,9 e 0,1, mas essas são as alíquotas de teste de 2026. O sistema segue a data da nota:
  - 2026: teste (0,1 e 0,9);
  - janeiro e fevereiro de 2027: o grupo não vai (o Simples só é obrigado em 01/03/2027, Ato Conjunto RFB/CGIBS 7/2026);
  - de 01/03/2027 em diante: grupo do Simples (NT 2026.005), com a alíquota do mês informada em Configurações › Fiscal.
  - A contadora concordou e vai mandar a alíquota efetiva todo mês. Sem ela, o sistema usa o Simples de Preço e tributação (10,75%).
- **CSC:** gerados em 23/12 para teste e produção, os dois com número 1 (`NFCE_CSC_ID=1`). Os códigos não ficam aqui.

## Respostas da contadora (30/12/2026)
- **Lei 12.741:** 6,3175% federal e 3,1825% estadual (3ª faixa do Simples, 9,5%). Mudam quando a loja muda de faixa: trocar em Configurações › Fiscal.
- 9,5% é a alíquota de tabela da faixa, antes da parcela a deduzir. Para o IBS/CBS de 03/2027 em diante precisa da alíquota efetiva do mês.

## Para a contadora mandar
- Lista de MVA do decreto do estado (ela vai mandar a lista geral). O NCM pode vir com ou sem ponto.

## Plano B
Se um dia a emissão direta der problema, existem emissores pagos (Focus NFe, Nuvem Fiscal, PlugNotas).
