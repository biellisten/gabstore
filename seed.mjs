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
