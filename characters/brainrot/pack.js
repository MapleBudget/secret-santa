// Italian Brainrot Pack: The Original Cast By Harry Brown. Images Live In public/characters/brainrot/.
export default {
  name: 'Italian Brainrot',
  // Optional Text Overrides For This Pack (Any Key From DEFAULT_TEXT In src/config.js)
  text: {
    siteName: 'Italian Brainrot Secret Santa',
    heroBadge: "🇮🇹 NATALE D'ORO EDITION 🎄",
    revealKicker: '🎄 TUNG TUNG TUNG SAHUR HAS SPOKEN! 🎄',
    revealDone: '🤫 Got it, Silenzio! (Keep it secret)',
    wrongPin: 'Wrong secret PIN! Tung Tung Tung Sahur is watching.',
    groupNamePlaceholder: 'e.g. Natale 2026',
    budgetPlaceholder: 'e.g. $25 / €25 + 1 espresso',
    roomCodePlaceholder: 'e.g. SAHUR42',
    yourNamePlaceholder: 'e.g. Marco',
    createButton: '🪵 Create Room & Get Invite Link',
    joinButton: '🐊 Fly Into Room',
    signupButton: '☕ Join Secret Santa',
    loginButton: '🥷 Log In to My Profile'
  },
  // Room Codes Look Like CROCO35: One Of These Words Plus Two Digits
  roomCodeWords: ['SAHUR', 'TRIPPI', 'LATTE', 'NINJA', 'CROCO', 'SHARK', 'BANANA', 'BRR'],
  // Character Names Are Read Aloud In An Italian Voice When Tapped
  voiceLang: 'it-IT',
  characters: [
  {
    id: 'tung-tung-sahur',
    name: 'Tung Tung Tung Sahur',
    title: '3 AM Holiday Wake-Up Log',
    catchphrase: 'TUNG TUNG TUNG SAHUR! Open your gifts or get bonked!',
    image: '/characters/brainrot/tung-tung-sahur.webp',
    accent: '#8B4513',
    badge: '🪵🔥'
  },
  {
    id: 'trippi-troppi',
    name: 'Trippi Troppi',
    title: 'Aquatic Feline Philosopher',
    catchphrase: 'Trippi troppi, troppa trippa — mystery shrimp energy!',
    image: '/characters/brainrot/trippi-troppi.webp',
    accent: '#00A896',
    badge: '🦐🐱'
  },
  {
    id: 'ballerina-cappuccina',
    name: 'Ballerina Cappuccina',
    title: 'Pirouette Latte Prima Donna',
    catchphrase: 'Mi mi mi! Graceful spins & extra foam under the tree!',
    image: '/characters/brainrot/ballerina-cappuccina.webp',
    accent: '#E05380',
    badge: '🩰☕'
  },
  {
    id: 'cappuccino-assassino',
    name: 'Cappuccino Assassino',
    title: 'Dual-Katana Espresso Ninja',
    catchphrase: 'Silenzio... silent night, deadly espresso wrap!',
    image: '/characters/brainrot/cappuccino-assassino.webp',
    accent: '#B91C1C',
    badge: '🥷☕'
  },
  {
    id: 'bombardiro-crocodilo',
    name: 'Bombardiro Crocodilo',
    title: 'Airborne Gift-Drop Reptile',
    catchphrase: 'Bombardiro Crocodilo! Incoming sleigh payload!',
    image: '/characters/brainrot/bombardiro-crocodilo.webp',
    accent: '#15803D',
    badge: '🐊✈️'
  },
  {
    id: 'tralalero-tralala',
    name: 'Tralalero Tralala',
    title: 'Three-Legged Sneaker Shark',
    catchphrase: 'Tralalero Tralala! Fresh blue kicks by the fireplace!',
    image: '/characters/brainrot/tralalero-tralala.webp',
    accent: '#1D4ED8',
    badge: '🦈👟'
  },
  {
    id: 'chimpanzini-bananini',
    name: 'Chimpanzini Bananini',
    title: 'Potassium Holiday Primate',
    catchphrase: 'Chimpanzini Bananini! Unpeeling pure festive chaos!',
    image: '/characters/brainrot/chimpanzini-bananini.webp',
    accent: '#CA8A04',
    badge: '🐒🍌'
  },
  {
    id: 'brr-brr-patapim',
    name: 'Brr Brr Patapim',
    title: 'Snowy Forest Stomp Spirit',
    catchphrase: 'Brr Brr Patapim! Big boots crunching through the snow!',
    image: '/characters/brainrot/brr-brr-patapim.webp',
    accent: '#047857',
    badge: '🌲❄️'
  }
]
};
