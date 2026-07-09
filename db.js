import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');

// Ensure database directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const MOCK_PRODUCTS = [
  {
    id: "prod_1",
    name: "Sony WH-1000XM5 Wireless Headphones",
    category: "Audio",
    price: 399.99,
    description: "Industry-leading noise-canceling headphones with exceptional sound quality, ultra-comfortable lightweight design, and 30-hour battery life. Features crystal-clear hands-free calling and smart intuitive controls.",
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80",
    rating: 4.8,
    stock: 15
  },
  {
    id: "prod_2",
    name: "Keychron Q1 Pro Custom Keyboard",
    category: "Peripherals",
    price: 199.50,
    description: "A premium 75% layout QMK/VIA wireless mechanical keyboard housed in a full CNC aluminum body. Features a double-gasket design, hot-swappable switches, and south-facing RGB backlights.",
    image: "https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?w=600&auto=format&fit=crop&q=80",
    rating: 4.7,
    stock: 8
  },
  {
    id: "prod_3",
    name: "iPhone 15 Pro Max (256GB)",
    category: "Smartphones",
    price: 1199.00,
    description: "Forged in titanium, featuring the groundbreaking A17 Pro chip, a customizable Action button, and the most powerful iPhone camera system ever with 5x optical zoom and 48MP resolution.",
    image: "https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=600&auto=format&fit=crop&q=80",
    rating: 4.9,
    stock: 10
  },
  {
    id: "prod_4",
    name: "Nike Air Max Plus Sneakers",
    category: "Footwear",
    price: 175.00,
    description: "Give your attitude an edge with the Nike Air Max Plus, a Tuned Air experience that offers premium stability and unbelievable cushioning. Featuring a prominent arch and wavy design lines.",
    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&auto=format&fit=crop&q=80",
    rating: 4.6,
    stock: 22
  },
  {
    id: "prod_5",
    name: "AeroPress Go Coffee Maker",
    category: "Kitchen",
    price: 49.95,
    description: "The ultimate travel coffee maker that brews smooth, delicious espresso-style coffee, cold brew, and American-style coffee in about a minute. Compact, lightweight, and extremely durable.",
    image: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600&auto=format&fit=crop&q=80",
    rating: 4.7,
    stock: 30
  },
  {
    id: "prod_6",
    name: "Hydro Flask 32 oz Wide Mouth",
    category: "Fitness & Outdoor",
    price: 44.95,
    description: "Double-wall vacuum-insulated stainless steel water bottle keeps drinks ice cold for up to 24 hours or piping hot for up to 12. Includes a leakproof straw lid and a durable powder coat finish.",
    image: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=600&auto=format&fit=crop&q=80",
    rating: 4.5,
    stock: 25
  }
];

function readJSON(filename, defaultData = []) {
  const filePath = path.join(DATA_DIR, filename);
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify(defaultData, null, 2), 'utf-8');
    return defaultData;
  }
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(content);
  } catch (err) {
    console.error(`Error reading database file ${filename}:`, err);
    return defaultData;
  }
}

function writeJSON(filename, data) {
  const filePath = path.join(DATA_DIR, filename);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

export const db = {
  getUsers: () => readJSON('users.json'),
  saveUsers: (users) => writeJSON('users.json', users),
  
  getProducts: () => readJSON('products.json', MOCK_PRODUCTS),
  saveProducts: (products) => writeJSON('products.json', products),
  
  getOrders: () => readJSON('orders.json'),
  saveOrders: (orders) => writeJSON('orders.json', orders)
};
