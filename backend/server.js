// server.js

const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 3000;

// Connect to MongoDB
const MONGO_URI = 'mongodb+srv://project_db_user:2yvZjf6W4p2c6oHa@cluster0.rrnutpb.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0';

mongoose.connect(MONGO_URI)
  .then(() => console.log('MongoDB connected successfully!'))
  .catch(err => console.error('MongoDB connection error:', err));

// Define Mongoose Schemas and Models
const productSchema = new mongoose.Schema({
  title: String,
  price: Number,
  img: String,
  desc: String,
});

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
});

const orderSchema = new mongoose.Schema({
  items: Array,
  userEmail: String,
  timestamp: { type: Date, default: Date.now },
});

const Product = mongoose.model('Product', productSchema);
const User = mongoose.model('User', userSchema);
const Order = mongoose.model('Order', orderSchema);

// Middleware
app.use(cors());
app.use(express.json());

// Secret key for JWT
const JWT_SECRET = 'your_super_secret_key'; // CHANGE THIS IN PRODUCTION

// API Routes

// Route for the root URL
app.get('/', (req, res) => {
  res.send('Backend is running successfully!');
});

// Route to get all products
app.get('/api/products', async (req, res) => {
  try {
    const products = await Product.find();
    res.json(products);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching products', error });
  }
});

// Route to get a single product by ID
app.get('/api/products/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json(product);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching product', error });
  }
});

// Route for user registration
app.post('/api/register', async (req, res) => {
  const { email, password } = req.body;
  try {
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({ email, password: hashedPassword });
    await newUser.save();

    res.status(201).json({ message: 'User registered successfully!' });
  } catch (error) {
    res.status(500).json({ message: 'Registration failed', error });
  }
});

// Route for user login
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: '1h' });
    res.json({ message: 'Logged in successfully', token });
  } catch (error) {
    res.status(500).json({ message: 'Login failed', error });
  }
});

// Route for processing an order
app.post('/api/orders', async (req, res) => {
  const { cart, userEmail } = req.body;
  if (!cart || cart.length === 0) {
    return res.status(400).json({ message: 'Cart is empty' });
  }
  
  try {
    const newOrder = new Order({ items: cart, userEmail });
    await newOrder.save();
    
    res.status(201).json({ message: 'Order processed successfully!', order: newOrder });
  } catch (error) {
    res.status(500).json({ message: 'Order processing failed', error });
  }
});

// Function to populate initial products if the collection is empty
async function populateProducts() {
  const count = await Product.countDocuments();
  if (count === 0) {
    const initialProducts = [
      { id: 1, title: "Wireless Headphones", price: 1799, img: "[https://cdn.thewirecutter.com/wp-content/media/2023/07/bluetoothheadphones-2048px-0876.jpg?auto=webp&quality=75&width=1024](https://cdn.thewirecutter.com/wp-content/media/2023/07/bluetoothheadphones-2048px-0876.jpg?auto=webp&quality=75&width=1024)", desc: "Experience crisp sound with long-lasting wireless headphones. Bluetooth 5.2, 40h battery." },
      { id: 2, title: "Fitness Tracker Watch", price: 1349, img: "[https://hips.hearstapps.com/hmg-prod/images/best-fitness-trackers-watches-women-655defb666097.png?crop=0.329xw:0.657xh;0.00641xw,0.176xh&resize=1200](https://hips.hearstapps.com/hmg-prod/images/best-fitness-trackers-watches-women-655defb666097.png?crop=0.329xw:0.657xh;0.00641xw,0.176xh&resize=1200)", desc: "Track your health all day. Heart-rate, sleep monitor, swim-ready, 12 days battery." },
      { id: 3, title: "Portable Bluetooth Speaker", price: 899, img: "[https://avstore.in/cdn/shop/files/1.AVStore-JBL-PartyBox-Encore-Essential-Portable-Bluetooth-Speaker-With-Light-Display-Front-Angled-View-Hero.jpg?v=1682414405&width=2048](https://avstore.in/cdn/shop/files/1.AVStore-JBL-PartyBox-Encore-Essential-Portable-Bluetooth-Speaker-With-Light-Display-Front-Angled-View-Hero.jpg?v=1682414405&width=2048)", desc: "Loud 360° audio, extra bass, water-resistant, up to 18h playtime." },
      { id: 4, title: "DSLR Camera", price: 22799, img: "[https://www.rramandigital.in/wp-content/uploads/2021/06/web_01_80.jpg](https://www.rramandigital.in/wp-content/uploads/2021/06/web_01_80.jpg)", desc: "Take lifelike photos with 24MP sensor, WiFi, 18-55mm lens, and 4K video support." },
      { id: 5, title: "Smart Watch Pro", price: 3249, img: "[https://temptindia.com/cdn/shop/files/Artboard1.png?v=1704273967](https://temptindia.com/cdn/shop/files/Artboard1.png?v=1704273967)", desc: "Full AMOLED, call, 110+ faces, 14-day battery, all key sensors & stylish build." },
      { id: 6, title: "Wireless Earbuds X", price: 1249, img: "[https://m.media-amazon.com/images/I/51d+U2c57mL._UF1000,1000_QL80_.jpg](https://m.media-amazon.com/images/I/51d+U2c57mL._UF1000,1000_QL80_.jpg)", desc: "Noise-cancel, 28h play, IPX5, Bluetooth 5.3, touch controls with mic." },
      { id: 7, title: "Office Laptop Bag", price: 749, img: "[https://agilitegear.com/cdn/shop/files/Laptop_Carrier_BK-1.webp?v=1723463423&width=1000](https://agilitegear.com/cdn/shop/files/Laptop_Carrier_BK-1.webp?v=1723463423&width=1000)", desc: "Sleek waterproof 16” laptop bag, padded, multi-pocket for travel & work." },
      { id: 8, title: "Gaming Mouse RGB", price: 499, img: "[https://images-cdn.ubuy.co.in/64e403e7ceed0e7b7f35c788-razer-deathadder-essential-wired-optical.jpg](https://images-cdn.ubuy.co.in/64e403e7ceed0e7b7f35c788-razer-deathadder-essential-wired-optical.jpg)", desc: "Dynamic RGB, 6 keys, 6400 DPI optical, ultra-lightweight for pro gaming." }
    ];
    await Product.insertMany(initialProducts);
    console.log('Initial products populated in MongoDB.');
  }
}

// Start the server
app.listen(PORT, async () => {
  await populateProducts();
  console.log(`Server is running on http://localhost:${PORT}`);
});

