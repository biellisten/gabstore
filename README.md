# GabStore — Loja virtual

Catálogo responsivo da GabStore (Teresina, PI), com carrinho e finalização pelo WhatsApp. Sem pagamento online. Treze produtos iniciais e fotografias fornecidas pelo proprietário.

## Executar localmente

Requisitos: Node.js 22.13+ (recomendado Node.js 24). Não há dependências externas.

```bash
npm start
```

Abra http://localhost:3000. Para habilitar o painel /admin, defina ADMIN_PASSWORD no ambiente (mínimo 12 caracteres, use uma senha forte e exclusiva):

```bash
ADMIN_PASSWORD='sua-senha-forte-aqui' npm start
```

No Windows PowerShell:

```powershell
$env:ADMIN_PASSWORD = 'sua-senha-forte-aqui'
npm start
```

A senha não deve ser publicada no GitHub. O estado inicial de disponibilidade é **Consulte disponibilidade**, pois o estoque real não foi informado. Confirme as especificações, condições e acessórios dos produtos antes de divulgar os anúncios. Os quatro novos kits incluem capas ilustrativas e as fotos originais; o painel permite adicionar até 12.

## Publicação
Este repositório contém a aplicação completa. Hospede em um serviço que execute Node.js 22.13+ com armazenamento persistente e HTTPS. O GitHub Pages sozinho não executa o servidor Node.js; um host estático também não permite o painel central de estoque.

- Comando de inicialização: `npm start`
- Variáveis: `NODE_ENV=production`, `ADMIN_PASSWORD` (secreta), `PORT` (normalmente fornecida pelo host), `DATA_DIR` (diretório em volume persistente).
- O host deve encaminhar o host público original nos pedidos HTTP; autenticação de produção requer HTTPS.
- Monte um volume persistente antes da primeira execução. O arquivo SQLite `gabstore.sqlite` contém catálogo, estoque, promoções e fotos adicionadas pelo painel. Faça backup regular do banco, usando ferramenta de backup SQLite ou com serviço parado. Não versione o banco, senha ou arquivos .env.
- Use uma única instância do servidor por volume SQLite. Alterações são públicas na próxima carga do catálogo.
- Entre em `/admin` com a senha configurada para criar, editar e excluir produtos, alterar categorias, gerenciar estoque e fotos.
- O estoque não é descontado automaticamente: os pedidos são negociados no WhatsApp, e o administrador atualiza a quantidade após confirmar a venda.

## Verificar
```bash
npm test
```

O carrinho utiliza armazenamento local do navegador. O fechamento monta uma mensagem com produtos, quantidades, subtotal e modalidade de entrega. A taxa é confirmada no atendimento. Sem avaliações ou números de vendas fictícios.

## Estrutura
- `server.mjs`: servidor HTTP, API, autenticação e SQLite.
- `seed.mjs`: treze produtos e categorias iniciais.
- `public/`: interface e fotografias.
- `test/`: testes da API e da persistência.
