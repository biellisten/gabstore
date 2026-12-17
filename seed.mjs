export const categories = ['Tecnologia e acessórios','Casa e cozinha','Ferramentas','Escritório','Decoração','Ciclismo'];
const row = (id,name,price,category,description,specs) => ({id,name,price,promo:null,category,description,specs,status:'consultar',stock:null,images:[ '/images/'+id+'.webp' ],featured:true});
export const products = [
 row('controle','Controle sem fio compatível com PS4 (não original)',7900,categories[0],'Controle sem fio para tornar suas sessões de jogo mais práticas. Produto compatível com PS4, não é um controle original Sony. Confirme a compatibilidade com outros dispositivos antes de comprar.',['Compatível com PS4','Conexão sem fio','Produto não original']),
 row('cadeira','Cadeira ergonômica de escritório',32900,categories[3],'Cadeira de escritório com encosto em tela, apoio de cabeça e braços. Uma opção para montar seu espaço de trabalho ou estudos.',['Encosto em tela','Apoio de cabeça','Base com rodízios']),
 row('freio','Freio hidráulico Shimano',23900,categories[5],'Freio hidráulico Shimano para bicicleta. Consulte o modelo exato, os itens inclusos e a compatibilidade com o seu quadro antes da compra.',['Marca Shimano','Sistema hidráulico','Aplicação em bicicleta']),
 row('precisao','Kit de chaves de precisão 25 em 1',3500,categories[2],'Kit compacto para pequenos reparos e manutenção de eletrônicos, com cabo e pontas intercambiáveis.',['25 em 1','Pontas intercambiáveis','Estojo compacto']),
 row('ferramentas','Kit de ferramentas multifuncional',3400,categories[2],'Conjunto de ferramentas em maleta organizadora, ideal para ajustes e pequenos reparos do dia a dia.',['Maleta organizadora','Ferramentas variadas','Uso doméstico']),
 row('afiador','Afiador de facas de 3 estágios',1900,categories[1],'Afiador manual de três estágios para a manutenção das facas de cozinha compatíveis.',['3 estágios','Afiador manual','Empunhadura']),
 row('facas','Kit de facas de cozinha 6 peças',4400,categories[1],'Conjunto de seis peças para o preparo de alimentos, com utensílios úteis na rotina da cozinha.',['6 peças','Utensílios de cozinha','Cabos escuros']),
 row('bonsai','Bonsai artificial decorativo',2900,categories[4],'Arranjo artificial em vaso branco para decorar mesas, prateleiras e outros ambientes. Não necessita de rega.',['Planta artificial','Vaso decorativo','Uso interno']),
 row('microfone','Microfone gamer RGB',15000,categories[0],'Microfone com iluminação RGB para compor seu setup. Consulte o tipo de conexão e os acessórios incluídos.',['Iluminação RGB','Uso em setup gamer','Consulte acessórios inclusos'])
];

const kit = (id, name, price, description, specs) => ({
  ...row(id, name, price, categories[2], description + ' A capa é ilustrativa. Veja a foto original na segunda imagem.', specs),
  images: ['/images/'+id+'.webp', '/images/'+id+'-original.webp']
});
products.push(
  kit('catraca46','Kit de catraca e soquetes 46 peças',5700,'Catraca, soquetes e extensões organizados em maleta para apertar e soltar parafusos e porcas.',['46 peças','Catraca manual','Maleta organizadora']),
  kit('precisao115','Kit de precisão 115 em 1',5900,'Kit para pequenos reparos em eletrônicos, com pontas intercambiáveis e acessórios para ajudar na abertura de aparelhos.',['115 em 1','Chave manual de precisão','Estojo com divisórias']),
  kit('lemon-tree','Kit parafusadeira doméstica Lemon Tree com maleta e recarga USB',8900,'Parafusadeira leve e portátil para montagens e ajustes em casa. A maleta reúne a ferramenta, as pontas e o extensor flexível.',['Marca Lemon Tree','Recarga via USB','Maleta para transporte']),
  kit('eletrica46','Chave de fenda elétrica de precisão recarregável 46 em 1 com pontas magnéticas',11900,'Chave elétrica em formato de caneta para pequenos parafusos e reparos de precisão. As pontas magnéticas ficam organizadas no estojo.',['46 em 1','Pontas magnéticas','Recarregável'])
);
