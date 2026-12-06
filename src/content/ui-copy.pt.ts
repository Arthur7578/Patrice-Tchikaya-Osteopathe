import { joinPlaces, type Places } from "./places";
import type { UiCopy } from "./ui-copy";

const all = (p: Places) => joinPlaces(p, "e");
const any = (p: Places) => joinPlaces(p, "ou");

/** Textes d'interface en portugais (Portugal), traduits de COPY_FR (ui-copy.ts) : mêmes clés, même sens. */
export const COPY_PT: UiCopy = {
  skipLink: "Ir para o conteúdo",
  home: "Início",
  nav: { about: "Sobre", motifs: "Motivos", faq: "FAQ", infos: "Acesso e preços" },
  navLabel: "Navegação principal",
  ratingOn: "no",
  googleMaps: "Google Maps",
  starRating: (value) => `Classificação: ${value} em 5`,
  cta: {
    book: "Marcar consulta online",
    bookShort: "Marcar",
    bookMobile: "Marcar consulta",
    call: (phone) => `Ligar para ${phone}`,
    callCabinet: (phone) => `Ligar para o consultório: ${phone}`,
    bookAt: (place) => `Marcar em ${place}`,
  },
  hero: {
    location: (places) => `${places.length > 1 ? "Consultórios" : "Consultório"} em ${all(places)}`,
    points: {
      ordonnance: "Sem receita médica",
      duree: (duration) => `Sessão de ${duration}`,
      mutuelle: "Fatura para o seu seguro de saúde",
      tarif: (price) => `Preço: ${price}`,
      confirmation: "Confirmação por e-mail",
    },
    cardTitle: (minutes) => `Consulta de ${minutes} min`,
    cardSubtitle: "Por marcação · sem receita médica",
  },
  about: { eyebrow: "Sobre", training: "Formação" },
  motifs: {
    eyebrow: "Motivos de consulta",
    title: (places) => `Porquê consultar um osteopata em ${all(places)}?`,
    intro: (places) =>
      `${places.length > 1 ? "Nos consultórios" : "No consultório"} de ${all(places)}, cada sessão começa com uma avaliação completa, para tratar a causa da dor e não apenas o sintoma.`,
    helpLine: "Tem dúvidas sobre a sua situação? Ligue para o consultório:",
    discover: (title) => `Saber mais: ${title}`,
  },
  motifPage: {
    breadcrumb: "Navegação estrutural",
    home: "Início",
    h1: (title, places) => `${title} em ${all(places)}`,
    ctaTitle: (places) => (places.length > 1 ? `Consultar em ${any(places)}` : `Consultar no consultório de ${all(places)}`),
    ctaText: (duration) =>
      `Sessão de ${duration}, sem receita médica. Marque online ou ligue para o consultório se tiver alguma pergunta antes de vir.`,
    related: "Leia também",
  },
  reviews: {
    eyebrow: "Opiniões de pacientes",
    title: "O que dizem os pacientes",
    source: "Opiniões no Google",
    ratingLabel: "Classificação",
    ratingCount: (count) => (count === 1 ? "1 opinião" : `${count} opiniões`),
    listLabel: "Opiniões de pacientes",
    seeAll: "Ver todas as opiniões no Google",
    leaveReview: "Deixar uma opinião",
    seeAllAt: (place) => `Ver opiniões no Google (${place})`,
    leaveReviewAt: (place) => `Deixar uma opinião (${place})`,
    translated: "Traduzido",
  },
  faq: {
    eyebrow: "FAQ",
    title: "Perguntas frequentes sobre osteopatia",
    more: (n) => (n === 1 ? "Ver a pergunta seguinte" : `Ver as outras ${n} perguntas`),
    helpTitle: "Não encontra a sua resposta?",
    helpText: "Ligue para o consultório, teremos todo o gosto em ajudar.",
  },
  infos: {
    eyebrow: "Informações práticas",
    title: "Informações práticas, acesso e preços",
    labels: {
      address: "Morada", phone: "Telefone", phoneOffice: "Consultório:", phoneMobile: "Telemóvel:", duration: "Duração", price: "Preço", payment: "Pagamento",
      reimbursement: "Reembolso", hours: "Horário", languages: "Línguas",
      train: "Comboio", bus: "Autocarro", parking: "Estacionamento", accessibility: "Acessibilidade",
    },
    transportTitle: "Como chegar ao consultório",
    moreTitle: "A saber",
    directions: "Itinerário",
    map: "Ver no Google Maps",
    paymentLink: "Como pagar com Wero",
    bookingTitle: "Marque a sua sessão online",
    bookingText: "Escolha um horário: receberá a confirmação por e-mail.",
    bookingFallback: "Abrir a agenda num novo separador",
    bookingExternalText: "Consulte as vagas disponíveis e marque a sua sessão na agenda online do consultório.",
    locationsIntro: (count: number) => `${count} consultórios, as mesmas sessões e o mesmo preço: escolha o mais prático para si.`,
    chooseLabel: "Escolher um consultório",
    chooseLink: "Morada, horário e acesso",
    sharedTitle: (count: number) => (count === 2 ? "Nos dois consultórios" : "Em todos os consultórios"),
    mobileFallback: "Telemóvel, se o consultório não atender:",
  },
  bookingInline: {
    loading: "A carregar a agenda…",
    failed: "Não foi possível carregar a agenda aqui.",
    open: "Abrir a agenda de marcações",
  },
  payment: {
    metaTitle: "Pagar a sua sessão com Wero",
    metaDescription: (places) =>
      `Pagar a sua sessão de osteopatia em ${all(places)} com Wero: os passos, porque é seguro e o que fazer se ainda não tiver Wero.`,
    step: (n) => `Passo ${n}: `,
  },
  articles: {
    metaTitle: "Todos os artigos",
    metaDescription: (places) =>
      `Todos os artigos ${places.length > 1 ? "dos consultórios" : "do consultório"} de osteopatia de ${all(places)}: motivos de consulta e informações práticas para preparar a sua sessão.`,
    title: "Todos os artigos",
    intro: (places) => `Os motivos de consulta e as informações práticas ${places.length > 1 ? "dos consultórios" : "do consultório"} de osteopatia de ${all(places)}, num só lugar.`,
  },
  locationName: (place: string) => `Consultório de ${place}`,
  footer: {
    cabinet: "Consultório",
    cabinets: "Consultórios",
    links: "Ligações",
    googleProfile: "Perfil no Google",
    legal: "Informações legais",
    privacy: "Privacidade",
    payment: "Pagar a sua sessão",
    articles: "Todos os artigos",
    cookies: "Gerir cookies",
  },
  cookies: {
    label: "Consentimento de cookies",
    text: "Este site utiliza cookies de medição de audiência (Google Tag Manager) apenas com o seu consentimento. Pode mudar de ideias a qualquer momento através da ligação «Gerir cookies» no fundo da página.",
    refuse: "Recusar",
    accept: "Aceitar",
  },
  notFound: {
    title: "Página não encontrada",
    text: "A página que procura não existe ou já não está disponível. Pode voltar à página inicial ou marcar uma consulta diretamente.",
  },
  ogImage: { tagline: (places) => `Osteopata em ${all(places)} – marcação online` },
  backToHome: "Voltar à página inicial",
  menu: { open: "Abrir o menu", close: "Fechar o menu", label: "Menu principal" },
  llms: {
    practical: "Informações práticas",
    motifs: "Motivos de consulta",
    guides: "Páginas informativas",
    faq: "Perguntas frequentes",
    pages: "Páginas do site",
    booking: "Marcação online",
    home: "Página inicial",
  },
  newTab: "(novo separador)",
  languages: { label: "Língua do site" },
  legalNotice: {
    title: "Informações legais",
    metaDescription: (name, title, places) => `Informações legais do site de ${name}, ${title} em ${all(places)}.`,
    publisher: "Editor do site",
    phone: "Telefone:",
    email: "E-mail:",
    regulated: "Profissão regulamentada",
    regulatedText: (name) =>
      `A osteopatia é uma profissão de saúde regulamentada no Grão-Ducado do Luxemburgo, incluída na lista das profissões de saúde fixada pela lei alterada de 26 de março de 1992 relativa ao exercício e à valorização de certas profissões de saúde (aditamento introduzido pela lei de 21 de agosto de 2018). ${name} exerce ao abrigo de uma autorização de exercício emitida pelo ministro da Saúde do Luxemburgo e consta do registo profissional mantido por esse ministério.`,
    authorization: "Número da autorização de exercício:",
    education: "Escola e ano do diploma:",
    vat: "Número de IVA / registo:",
    hosting: "Alojamento",
    hostingText: "Este site está alojado pela Vercel Inc. — morada e informações legais disponíveis em",
    credits: "Créditos",
    creditsText: (name) => `Conceção e desenvolvimento: ${name}. Fotografias: todos os direitos reservados`,
    translationNote: "Tradução da versão francesa, que prevalece em caso de divergência.",
  },
  privacy: {
    title: "Privacidade",
    metaDescription: (name, title, places) => `Política de privacidade do site de ${name}, ${title} em ${all(places)}.`,
    collected: "Dados recolhidos por este site",
    collectedText: "Este site não tem nenhum formulário. Não instala nenhum cookie sem o seu consentimento expresso.",
    gtm: "Google Tag Manager (com o seu consentimento)",
    gtmText:
      "Este site utiliza o Google Tag Manager, carregado apenas se o aceitar através da faixa apresentada na sua primeira visita. Enquanto não der o seu consentimento (ou se o recusar), nenhum cookie relacionado com esta ferramenta é instalado e nenhum script correspondente é carregado.",
    gtmChoice: "Pode alterar a sua escolha a qualquer momento através da ligação «Gerir cookies» no fundo da página, que volta a abrir a faixa de consentimento.",
    booking: "Marcação online",
    bookingText:
      "As marcações são feitas através de um serviço externo de reservas online, carregado apenas por sua iniciativa (passar o rato, clicar ou aproximar-se da agenda). Os dados que introduz para reservar um horário (nome, e-mail, telefone) são tratados diretamente por esse serviço, segundo a sua própria política de privacidade. Este site não tem acesso a nenhum desses dados.",
    bookingExternalText: (host: string) =>
      `As marcações são feitas através de um serviço externo de reservas online (${host}). Os botões de marcação abrem a sua página de reservas: nenhum dos seus scripts é carregado neste site. Os dados que introduz para reservar um horário são tratados diretamente por esse serviço, segundo a sua própria política de privacidade. Este site não tem acesso a nenhum desses dados.`,
    audience: "Medição de audiência sem cookies",
    audienceText:
      "Se uma medição de audiência da Vercel estiver também ativada, funciona sem cookies e sem dados pessoais identificáveis, apenas para fins estatísticos. Conta também os cliques nos botões de marcação, registando apenas a localização do botão (cabeçalho, página inicial, FAQ…), para saber quais são úteis.",
    rights: "Os seus direitos",
    rightsText: (name, phone) =>
      `Nos termos do Regulamento Geral sobre a Proteção de Dados (RGPD), tem o direito de acesso, retificação, apagamento e oposição relativamente aos seus dados pessoais. Para qualquer questão, pode contactar ${name} através do ${phone}.`,
    authority: "Autoridade de controlo competente no Luxemburgo: Commission nationale pour la protection des données (CNPD).",
  },
  meta: {
    homeTitle: (places, name) =>
      places.length > 1 ? `Osteopata em ${all(places)} | ${name}` : `Osteopata em ${all(places)} – ${name}, D.O.`,
    homeDescription: (places, duration) =>
      `${places.length > 1 ? "Consultórios" : "Consultório"} de osteopatia em ${all(places)} (Luxemburgo): costas, pescoço, articulações, desporto e lesões ligadas ao trabalho. Sessão de ${duration}. Marcação online.`,
    titleTemplate: (name, places) => `%s | ${name}, osteopata em ${all(places)}`,
    motifLocal: (places) => `Osteopata em ${all(places)}, sem receita médica.`,
    imageAlt: (name, title, places) => `${name}, ${title} em ${all(places)}`,
    websiteName: (name, places) => `${name} – Osteopata em ${all(places)}`,
    knowsAbout: { osteopathy: "Osteopatia", msd: "Perturbações músculo-esqueléticas", handball: "Andebol" },
  },
};
