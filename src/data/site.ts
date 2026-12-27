// Facts about the business. `null` means the owner has not confirmed it yet:
// the test site marks the gap, and the live build stops until it is filled in.

export const LIVE = process.env.SITE_MODE === 'live';

export const site = {
  name: 'AriyaArth Enterprises',
  url: 'https://ariyaarth.in',
  whatsapp: '919022202927',
  phones: [
    { tel: '+919022202927', text: '90222 02927' },
    { tel: '+918010089316', text: '80100 89316' },
  ],
  email: 'ariyaarthenterprises@gmail.com',
  address: {
    street: 'Shop No. 14, Building A, Mandarin Court, Nirvana Nest, Opp. Govt. Primary School, Gaulem Bhat',
    locality: 'Chimbel, Panjim',
    region: 'Goa',
    postcode: '403006',
  },
  directions: 'https://www.google.com/maps/dir/?api=1&destination=Mandarin+Court,+Chimbel,+Goa+403006',
  mapEmbed:
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3844.757193630656!2d73.85698377489069!3d15.497554985101662!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bbfba1a1c32729b%3A0xe54e3fe72cfb0287!2sMandarin%20Court!5e0!3m2!1sen!2sin!4v1716834000000!5m2!1sen!2sin',
  // Web3Forms access keys are public by design: they only allow sending mail to the owner.
  formKey: '184edbd7-7fd7-4f72-853a-318c185b6399',

  // From the owner's previous website
  hours: { text: '9 am to 8 pm', schema: 'Mo-Sa 09:00-20:00' } as null | { text: string; schema: string },
  minimumOrder: 'Minimum quantities apply to some products.' as null | string,

  // Waiting for the owner
  payment: null as null | string,
  returns: null as null | string,
  delivery: null as null | string,
  story: null as null | string[],
  team: null as null | string,
  showroomPhoto: null as null | string, // a file in public/photos, e.g. '/photos/showroom.webp'
  teamPhoto: null as null | string,
  facebook: null as null | string,
  instagram: null as null | string,
};

export const fullAddress = `${site.address.street}, ${site.address.locality}, ${site.address.region} ${site.address.postcode}`;

// `status` is what the owner confirms, for example "Authorised distributor". Never guess it.
export const brands: { name: string; status: string | null }[] = [
  { name: 'Van Heusen', status: null },
  { name: 'Macroman', status: null },
  { name: 'Bodycare', status: null },
  { name: 'Reebok', status: null },
];

export const categories = [
  { slug: 't-shirts', name: 'T-shirts', photo: 'tshirts', alt: 'Folded crew-neck T-shirts in six colours', focus: '50% 85%' },
  { slug: 'trackpants', name: 'Trackpants', photo: 'trackpants', alt: 'Navy trackpants on a hanger', focus: '40% 50%' },
  { slug: 'joggers', name: 'Joggers', photo: 'joggers', alt: 'Folded grey joggers', focus: '50% 60%' },
  { slug: 'shorts', name: 'Shorts', photo: 'shorts', alt: 'Folded shorts in four colours', focus: '50% 60%' },
  { slug: 'innerwear', name: 'Innerwear', photo: 'innerwear', alt: 'Folded innerwear on a shelf', focus: '50% 50%' },
  { slug: 'sportswear', name: 'Sportswear', photo: null, alt: '', focus: '50% 50%' },
  { slug: 'socks', name: 'Socks', photo: 'socks', alt: 'Pairs of patterned socks on a table', focus: '20% 60%' },
  { slug: 'handkerchiefs', name: 'Handkerchiefs', photo: 'handkerchiefs', alt: 'Four folded handkerchiefs', focus: '50% 50%' },
] as const;

// A town page goes live only when it has its own real details.
export const towns: { slug: string; name: string; details: null | { days: string; charge: string; notes: string } }[] = [
  { slug: 'panjim', name: 'Panjim', details: null },
  { slug: 'mapusa', name: 'Mapusa', details: null },
  { slug: 'margao', name: 'Margao', details: null },
  { slug: 'vasco', name: 'Vasco', details: null },
];

export const steps = [
  { title: 'Choose', text: 'Add products and quantities to your enquiry list.' },
  { title: 'Send', text: 'The whole list goes to us in one WhatsApp message.' },
  { title: 'Confirm', text: 'We reply with price, stock and delivery date.' },
  { title: 'Receive', text: 'Collect from the showroom, or we deliver to your shop.' },
];

export function whatsappLink(message = 'Hello AriyaArth, I would like to make a wholesale enquiry.') {
  return `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(message)}`;
}
