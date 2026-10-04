# App de Pedidos — Bom nas Tortas

Um app de pedidos bonito para celular: o cliente cria conta, monta o carrinho com todo o cardápio do catálogo e finaliza enviando o pedido pronto pelo WhatsApp (21) 98750-1145.

## Visual
- Estilo "confeitaria artesanal": creme quente, dourado-mel e marrom-chocolate (as cores dos cartazes), com detalhes de trigo.
- Títulos com fonte manuscrita elegante + texto moderno e legível. Pensado primeiro para celular.
- Fotos de produtos geradas para cada categoria (tortas, docinhos, salgados, pães, kits).
- Animações suaves ao adicionar ao carrinho; barra de carrinho fixa no rodapé.

## Telas
1. **Início** — capa com logo "Miguel Bom nas Tortas", destaques (Kits Festa, Tortas), atalhos de categoria e avisos (antecedência, 50% de sinal).
2. **Cardápio** — abas por categoria:
   - Torta Modelo Simples (P R$30, M R$55, G R$85, Quadrada R$95)
   - Torta Modelo Color (P R$40, M R$65, G R$93, Quadrada R$105; +R$5 pela 3ª cor)
   - Torta Salgada de frango com requeijão (Retangular 1/2/3, preço normal e no dinheiro)
   - Docinhos (10/20/50/100, à vista ou cartão) com escolha de sabores
   - Salgadinhos (cento congelado R$30 / frito R$40)
   - Pães (cachorro-quente, hambúrguer, mini, pão tipo A metro)
   - Kits (Festa 0, 1, 2, Básico, Escola, Coffee Break)
3. **Monte sua torta** — escolha tamanho, massa (branca ou chocolate, com aviso de 24h), até 2 recheios (15 sabores com descrição), cores (Color) ou cobertura grátis (Simples), frase de brinde e observações. Preço atualiza na hora.
4. **Carrinho** — alterar quantidades, remover, forma de pagamento (Pix/dinheiro ou cartão — o preço muda conforme a tabela), data desejada de retirada/entrega (bloqueia datas com menos antecedência do que o item exige), total e valor do sinal de 50%.
5. **Finalizar** — abre o WhatsApp com a mensagem pronta: nome, telefone, itens detalhados, data, pagamento, total e sinal. O pedido também fica salvo no histórico.
6. **Entrar / Criar conta** — e-mail e senha, com "esqueci minha senha".
7. **Minha conta** — nome, telefone e endereço (preenchem a mensagem automaticamente) e histórico de pedidos com botão "pedir de novo".
8. **Informações** — regras (antecedência, sinal, cancelamento, armazenamento), guia "como fritar salgadinhos", contatos e Instagram @bomnastortas.

## Pagamento
O pagamento acontece combinado pelo WhatsApp (sinal de 50% via Pix etc.), como a loja já trabalha. O app mostra o total e o valor do sinal. Pagamento online pelo cartão pode ser adicionado depois, se quiser.

## Detalhes técnicos
- Lovable Cloud: login por e-mail/senha, tabela de perfis (nome, telefone, endereço) e tabela de pedidos com segurança por usuário.
- Cardápio como dados fixos no código (fácil de ajustar preços).
- Carrinho salvo no aparelho; link `wa.me/5521987501145?text=...` com a mensagem codificada.
- Rotas separadas por tela, com títulos e descrições próprios para compartilhamento.
