import type { Credit, PhotoClue } from './types.ts';

/** The first option is always the right one. Photos are in public/ph. */
export const PLACES: PhotoClue[] = [
  {
    photo: 'machu',
    options: ['Peru', 'Bolivia', 'Ecuador', 'Mexico'],
    fact: 'Machu Picchu, the Inca city high in the Andes.',
  },
  {
    photo: 'petra',
    options: ['Jordan', 'Egypt', 'Turkey', 'Morocco'],
    fact: 'The Monastery at Petra, carved straight into the rock.',
  },
  {
    photo: 'angkor',
    options: ['Cambodia', 'Thailand', 'Vietnam', 'Indonesia'],
    fact: 'Angkor Wat. It is so loved that it is on the national flag.',
  },
  {
    photo: 'hagia',
    options: ['Istanbul', 'Cairo', 'Athens', 'Dubai'],
    fact: 'Hagia Sophia, nearly 1,500 years old.',
  },
  {
    photo: 'sydney',
    options: ['Sydney', 'Auckland', 'Melbourne', 'Singapore'],
    fact: 'The Sydney Opera House.',
  },
  {
    photo: 'hawa',
    options: ['Jaipur', 'Udaipur', 'Jodhpur', 'Agra'],
    fact: 'Hawa Mahal, the Palace of Winds.',
  },
  {
    photo: 'charminar',
    options: ['Hyderabad', 'Lucknow', 'Delhi', 'Bhopal'],
    fact: 'Charminar, built in 1591.',
  },
  {
    photo: 'golden',
    options: ['Amritsar', 'Varanasi', 'Patna', 'Chandigarh'],
    fact: 'The Golden Temple.',
  },
  {
    photo: 'marina',
    options: ['Singapore', 'Dubai', 'Hong Kong', 'Macau'],
    fact: 'Marina Bay Sands, with a pool on the roof.',
  },
  {
    photo: 'colosseum',
    options: ['Rome', 'Athens', 'Verona', 'Naples'],
    fact: 'The Colosseum.',
  },
  {
    photo: 'chichen',
    options: ['Mexico', 'Guatemala', 'Peru', 'Egypt'],
    fact: 'Chichen Itza, a Maya city in Yucatán.',
  },
  {
    photo: 'moai',
    options: ['Easter Island', 'Hawaii', 'Fiji', 'Galápagos Islands'],
    fact: 'The moai of Easter Island, which belongs to Chile.',
  },
  {
    photo: 'rushmore',
    options: ['South Dakota', 'Colorado', 'Arizona', 'Montana'],
    fact: 'Mount Rushmore.',
  },
];

export const DISHES: PhotoClue[] = [
  {
    photo: 'dosa',
    options: ['Masala dosa', 'Uttapam', 'Kathi roll', 'Crêpe'],
    fact: 'South Indian, crisp and usually stuffed with spiced potato.',
  },
  {
    photo: 'paella',
    options: ['Paella', 'Biryani', 'Jambalaya', 'Risotto'],
    fact: 'From Valencia in Spain.',
  },
  {
    photo: 'baklava',
    options: ['Baklava', 'Kunafa', 'Spanakopita', 'Soan papdi'],
    fact: 'Layers of pastry, pistachio and syrup.',
  },
  {
    photo: 'vadapav',
    options: ['Vada pav', 'Pav bhaji', 'Dabeli', 'Aloo tikki burger'],
    fact: 'A Mumbai street food favourite.',
  },
  {
    photo: 'jalebi',
    options: ['Jalebi', 'Funnel cake', 'Ghevar', 'Churros'],
    fact: 'Fried batter soaked in syrup.',
  },
  {
    photo: 'gulab',
    options: ['Gulab jamun', 'Rasgulla', 'Doughnut holes', 'Falafel'],
    fact: 'Milk dumplings in sugar syrup.',
  },
  {
    photo: 'tiramisu',
    options: ['Tiramisu', 'Opera cake', 'Black Forest cake', 'Brownie'],
    fact: 'Its name is Italian for pick me up.',
  },
  {
    photo: 'panipuri',
    options: ['Pani puri', 'Dahi vada', 'Kachori', 'Arancini'],
    fact: 'Also called golgappa or puchka.',
  },
  {
    photo: 'dhokla',
    options: ['Dhokla', 'Cornbread', 'Khandvi', 'Lemon cake'],
    fact: 'A steamed Gujarati snack.',
  },
];

export const ANIMALS: PhotoClue[] = [
  {
    photo: 'capybara',
    options: ['Capybara', 'Beaver', 'Wombat', 'Groundhog'],
    fact: 'The largest rodent in the world.',
  },
  {
    photo: 'koala',
    options: ['Koala', 'Sloth', 'Lemur', 'Wombat'],
    fact: 'Koalas sleep for most of the day.',
  },
  {
    photo: 'redpanda',
    options: ['Red panda', 'Fox', 'Raccoon', 'Tanuki'],
    fact: 'Not a close relative of the giant panda.',
  },
  {
    photo: 'chameleon',
    options: ['Chameleon', 'Iguana', 'Gecko', 'Bearded dragon'],
    fact: 'This one is a panther chameleon.',
  },
  {
    photo: 'meerkat',
    options: ['Meerkats', 'Prairie dogs', 'Ferrets', 'Squirrels'],
    fact: 'They take turns standing guard.',
  },
  {
    photo: 'penguin',
    options: ['Penguins', 'Puffins', 'Pelicans', 'Storks'],
    fact: 'These are emperors, the biggest penguins of all.',
  },
  {
    photo: 'peacock',
    options: ['Peacock', 'Pheasant', 'Turkey', 'Parrot'],
    fact: 'The national bird of India.',
  },
  {
    photo: 'otter',
    options: ['Sea otter', 'Seal', 'Beaver', 'Walrus'],
    fact: 'Sea otters sometimes hold hands while they sleep.',
  },
  {
    photo: 'leopard',
    options: ['Snow leopard', 'Cheetah', 'Lynx', 'Jaguar'],
    fact: 'Known as the ghost of the mountains.',
  },
];

export const CREDITS: Record<string, Credit> = {
  machu: {
    author: 'Draceane',
    license: 'CC BY-SA 4.0',
    url: 'https://commons.wikimedia.org/wiki/File:Machu_Picchu%2C_2023_%28012%29.jpg',
  },
  petra: {
    author: 'Azurfrog',
    license: 'CC BY-SA 3.0',
    url: 'https://commons.wikimedia.org/wiki/File:Al_Deir_Petra.JPG',
  },
  angkor: {
    author: 'Bjørn Christian Tørrissen',
    license: 'CC BY-SA 4.0',
    url: 'https://commons.wikimedia.org/wiki/File:Angkor_Wat.jpg',
  },
  hagia: {
    author: 'Adli Wahid',
    license: 'CC BY-SA 3.0',
    url: 'https://commons.wikimedia.org/wiki/File:Hagia_Sophia_%28228968325%29.jpeg',
  },
  sydney: {
    author: 'Matthew Field',
    license: 'CC BY-SA 3.0',
    url: 'https://commons.wikimedia.org/wiki/File:Sydney_opera_house_side_view.jpg',
  },
  hawa: {
    author: 'Chainwit.',
    license: 'CC BY-SA 4.0',
    url: 'https://commons.wikimedia.org/wiki/File:East_facade_Hawa_Mahal_Jaipur_from_ground_level_%28July_2022%29_-_img_01.jpg',
  },
  charminar: {
    author: 'DidierTais',
    license: 'CC BY-SA 3.0',
    url: 'https://commons.wikimedia.org/wiki/File:Charminar_Hyderabad_1.jpg',
  },
  golden: {
    author: 'Shagil Kannur',
    license: 'CC BY-SA 4.0',
    url: 'https://commons.wikimedia.org/wiki/File:The_Golden_Temple_of_Amrithsar_7.jpg',
  },
  marina: {
    author: 'Supanut Arunoprayote',
    license: 'CC BY 4.0',
    url: 'https://commons.wikimedia.org/wiki/File:Marina_Bay_Sands_%28I%29.jpg',
  },
  colosseum: {
    author: 'FeaturedPics',
    license: 'CC BY-SA 4.0',
    url: 'https://commons.wikimedia.org/wiki/File:Colosseo_2020.jpg',
  },
  chichen: {
    author: 'Daniel Schwen',
    license: 'CC BY-SA 4.0',
    url: 'https://commons.wikimedia.org/wiki/File:Chichen_Itza_3.jpg',
  },
  moai: {
    author: 'Ian Sewell',
    license: 'CC BY 2.5',
    url: 'https://commons.wikimedia.org/wiki/File:AhuTongariki.JPG',
  },
  rushmore: {
    author: 'Thomas Wolf, www.foto-tw.de',
    license: 'CC BY-SA 3.0',
    url: 'https://commons.wikimedia.org/wiki/File:Mount_Rushmore_detail_view_%28100MP%29.jpg',
  },
  dosa: {
    author: 'Yakshitha',
    license: 'CC BY-SA 4.0',
    url: 'https://commons.wikimedia.org/wiki/File:Masala_Dosa_2023.jpg',
  },
  paella: {
    author: 'Jan Harenburg',
    license: 'CC BY-SA 4.0',
    url: 'https://commons.wikimedia.org/wiki/File:01_Paella_Valenciana_original.jpg',
  },
  baklava: {
    author: 'Sakaman',
    license: 'CC BY-SA 4.0',
    url: 'https://commons.wikimedia.org/wiki/File:Baklava%281%29.png',
  },
  vadapav: {
    author: 'Rutvi Mistry',
    license: 'CC BY-SA 4.0',
    url: 'https://commons.wikimedia.org/wiki/File:Vada_Pav-Indian_street_food.JPG',
  },
  jalebi: {
    author: 'Gpkp',
    license: 'CC BY-SA 4.0',
    url: 'https://commons.wikimedia.org/wiki/File:Basavanagudi_Kadalekai_Parishe_%282025%29_Bangalore_%2886%29.jpg',
  },
  gulab: {
    author: 'Sapra5379',
    license: 'CC BY-SA 4.0',
    url: 'https://commons.wikimedia.org/wiki/File:Gulab-jamun-wallpaper-1.jpg',
  },
  tiramisu: {
    author: 'Raffaele Diomede',
    license: 'CC BY 2.0',
    url: 'https://commons.wikimedia.org/wiki/File:Tiramisu_-_Raffaele_Diomede.jpg',
  },
  panipuri: {
    author: 'Sruthi612',
    license: 'CC BY-SA 4.0',
    url: 'https://commons.wikimedia.org/wiki/File:Pani_Puri1.JPG',
  },
  dhokla: {
    author: 'Samirluhar99',
    license: 'CC BY-SA 4.0',
    url: 'https://commons.wikimedia.org/wiki/File:Dhokla_on_Gujrart.jpg',
  },
  capybara: {
    author: 'Giles Laurent',
    license: 'CC BY-SA 4.0',
    url: 'https://commons.wikimedia.org/wiki/File:Capybaracropped.jpg',
  },
  koala: {
    author: 'Diliff',
    license: 'CC BY-SA 3.0',
    url: 'https://commons.wikimedia.org/wiki/File:Koala_climbing_tree.jpg',
  },
  redpanda: {
    author: 'Mathias Appel',
    license: 'CC0',
    url: 'https://commons.wikimedia.org/wiki/File:Red_Panda_%2824986761703%29.jpg',
  },
  chameleon: {
    author: 'Rod Waddington',
    license: 'CC BY-SA 2.0',
    url: 'https://commons.wikimedia.org/wiki/File:Panther_Chameleon_738367_%28cropped%29.jpg',
  },
  meerkat: {
    author: 'Charles J. Sharp',
    license: 'CC BY-SA 4.0',
    url: 'https://commons.wikimedia.org/wiki/File:Meerkat_%28Suricata_suricatta%29_Tswalu.jpg',
  },
  penguin: {
    author: 'Ian Duffy',
    license: 'CC BY 2.0',
    url: 'https://commons.wikimedia.org/wiki/File:Aptenodytes_forsteri_-Snow_Hill_Island%2C_Antarctica_-adults_and_juvenile-8.jpg',
  },
  peacock: {
    author: 'Kandukuru Nagarjun',
    license: 'CC BY 2.0',
    url: 'https://commons.wikimedia.org/wiki/File:Peacock_on_tree_%2852077240794%29.jpg',
  },
  otter: {
    author: 'Marshal Hedin',
    license: 'CC BY-SA 2.0',
    url: 'https://commons.wikimedia.org/wiki/File:Sea_Otter_%28Enhydra_lutris%29_%2825169790524%29_crop.jpg',
  },
  leopard: {
    author: 'Irbis1983',
    license: 'Public domain',
    url: 'https://commons.wikimedia.org/wiki/File:Irbis4.JPG',
  },
};
