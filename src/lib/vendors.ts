export type Vendor = {
  id?: string;
  slug: string;
  name: string;
  category: string;
  neighborhood: string;
  city: string;
  priceLabel: string;
  priceValue: number;
  unit: string;
  rating: string;
  reviewCount: number;
  image: string;
  imageAlt: string;
  description: string;
  capacity: string;
  experience: string;
  packages: { name: string; price: string; detail: string }[];
  highlights: string[];
  isSample?: boolean;
  reviews?: { rating: number; title: string; feedback: string }[];
};

// Demo listings only. Replace with approved vendor records before launch.
export const vendors: Vendor[] = [
  {
    slug: "royal-grand-function-hall",
    name: "Royal Grand Function Hall",
    category: "Function Halls",
    neighborhood: "Charminar",
    city: "Hyderabad",
    priceLabel: "₹1.8L onwards",
    priceValue: 180000,
    unit: "per event",
    rating: "4.8",
    reviewCount: 89,
    image: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1400&q=85",
    imageAlt: "Warmly lit wedding reception hall with banquet tables",
    description: "A welcoming Hyderabad venue for celebrations that bring every generation together. Explore flexible hall layouts, thoughtful service and clear event packages.",
    capacity: "Up to 1,200 guests",
    experience: "12 years hosting celebrations",
    packages: [
      { name: "Classic celebration", price: "₹1,80,000", detail: "Hall, standard seating and event coordination" },
      { name: "Grand evening", price: "₹2,60,000", detail: "Hall, premium seating and stage lighting" },
    ],
    highlights: ["Air-conditioned hall", "Bridal room", "In-house parking", "Outside catering welcome"],
  },
  {
    slug: "ahmed-catering",
    name: "Ahmed Catering",
    category: "Catering",
    neighborhood: "Tolichowki",
    city: "Hyderabad",
    priceLabel: "₹450 per plate",
    priceValue: 450,
    unit: "per plate",
    rating: "4.7",
    reviewCount: 64,
    image: "https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=1400&q=85",
    imageAlt: "Elegant buffet spread prepared for a celebration",
    description: "Hyderabadi menus prepared for family gatherings and large celebrations, with tasting appointments and flexible vegetarian and non-vegetarian packages.",
    capacity: "100–2,000 guests",
    experience: "9 years serving Hyderabad",
    packages: [
      { name: "Classic veg", price: "₹450", detail: "Per plate · 2 starters, 4 mains, 2 desserts" },
      { name: "Royal Walima", price: "₹650", detail: "Per plate · biryani, haleem and live dessert counter" },
    ],
    highlights: ["Menu tasting", "Service staff", "Crockery and cutlery", "Custom menus"],
  },
  {
    slug: "blossom-decorators",
    name: "Blossom Decorators",
    category: "Decoration",
    neighborhood: "Banjara Hills",
    city: "Hyderabad",
    priceLabel: "₹75,000 onwards",
    priceValue: 75000,
    unit: "per event",
    rating: "4.9",
    reviewCount: 52,
    image: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1400&q=85",
    imageAlt: "Floral wedding ceremony installation with soft evening light",
    description: "Floral styling and stage design shaped around your venue, palette and celebration. Share inspiration and receive a considered proposal for your event.",
    capacity: "Indoor and outdoor events",
    experience: "7 years creating celebrations",
    packages: [
      { name: "Garden setting", price: "₹75,000", detail: "Stage florals, entrance styling and table accents" },
      { name: "Signature evening", price: "₹1,45,000", detail: "Custom stage, guest arrival and ambient lighting" },
    ],
    highlights: ["Custom mood boards", "Fresh floral options", "Setup and teardown", "Venue walkthrough"],
  },
  {
    slug: "star-photography",
    name: "Star Photography",
    category: "Photography",
    neighborhood: "Jubilee Hills",
    city: "Hyderabad",
    priceLabel: "₹45,000 onwards",
    priceValue: 45000,
    unit: "per event",
    rating: "4.8",
    reviewCount: 71,
    image: "https://images.unsplash.com/photo-1537633552985-df8429e8048b?auto=format&fit=crop&w=1400&q=85",
    imageAlt: "Couple celebrating together beneath warm string lights",
    description: "A documentary-led photography team focused on the people, details and small moments that make a wedding feel like yours.",
    capacity: "Photo and video teams",
    experience: "10 years documenting weddings",
    packages: [
      { name: "Essential stories", price: "₹45,000", detail: "One photographer, 6 hours, edited gallery" },
      { name: "Full celebration", price: "₹95,000", detail: "Photo and film team, 10 hours, highlight film" },
    ],
    highlights: ["Edited digital gallery", "Candid coverage", "Pre-event consultation", "Albums available"],
  },
];

export const categories = ["Function Halls", "Catering", "Decoration", "Photography", "Makeup & Beauty", "Bands & DJs", "Event Organizers"];

export function getVendor(slug: string) {
  return vendors.find((vendor) => vendor.slug === slug);
}
