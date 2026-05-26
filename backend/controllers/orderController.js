const { pool } = require('../config/pg');
const { getVendorById } = require('../services/vendorService');
const crypto = require('crypto');

// Create a new order
const createOrder = async (req, res) => {
  try {
    const { vendorId, items, customerName, customerPhone, deliveryAddress, customerNote, deliveryLongitude, deliveryLatitude } = req.body;

    if (!vendorId || !items || !items.length || !customerName || !customerPhone || !deliveryAddress) {
      return res.status(400).json({ error: 'Vui lòng cung cấp đầy đủ thông tin đơn hàng' });
    }

    const vendor = await getVendorById(vendorId);
    if (!vendor) {
      return res.status(404).json({ error: 'Không tìm thấy cửa hàng' });
    }

    // Calculate total amount
    let totalAmount = 0;
    const orderItems = items.map(item => {
      totalAmount += item.price * item.quantity;
      return {
        name: item.name,
        price: item.price,
        quantity: item.quantity
      };
    });

    const orderId = 'ord_' + crypto.randomBytes(4).toString('hex');
    const customerId = req.user ? req.user.id : null;

    const query = `
      INSERT INTO orders (id, vendor_id, vendor_name, customer_name, customer_phone, delivery_address, items, total_amount, status, customer_note, customer_id, delivery_longitude, delivery_latitude)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING *;
    `;
    const params = [
      orderId,
      vendorId,
      vendor.name,
      customerName,
      customerPhone,
      deliveryAddress,
      JSON.stringify(orderItems),
      totalAmount,
      'pending',
      customerNote || '',
      customerId,
      deliveryLongitude !== undefined ? parseFloat(deliveryLongitude) : null,
      deliveryLatitude !== undefined ? parseFloat(deliveryLatitude) : null
    ];

    const result = await pool.query(query, params);
    const row = result.rows[0];

    const formattedOrder = {
      _id: row.id,
      vendor: row.vendor_id,
      vendorName: row.vendor_name,
      customerName: row.customer_name,
      customerPhone: row.customer_phone,
      deliveryAddress: row.delivery_address,
      items: row.items,
      totalAmount: row.total_amount,
      status: row.status,
      customerNote: row.customer_note,
      customerId: row.customer_id,
      deliveryLongitude: row.delivery_longitude ? Number(row.delivery_longitude) : null,
      deliveryLatitude: row.delivery_latitude ? Number(row.delivery_latitude) : null,
      createdAt: row.created_at
    };

    res.status(201).json(formattedOrder);
  } catch (error) {
    console.error('Error creating order in Postgres:', error.message);
    res.status(500).json({ error: error.message });
  }
};

// Get order details by ID
const getOrderById = async (req, res) => {
  try {
    const query = 'SELECT * FROM orders WHERE id = $1 LIMIT 1;';
    const result = await pool.query(query, [req.params.id]);

    if (!result.rows.length) {
      return res.status(404).json({ error: 'Không tìm thấy đơn hàng' });
    }

    const row = result.rows[0];
    const formattedOrder = {
      _id: row.id,
      vendor: row.vendor_id,
      vendorName: row.vendor_name,
      customerName: row.customer_name,
      customerPhone: row.customer_phone,
      deliveryAddress: row.delivery_address,
      items: row.items,
      totalAmount: row.total_amount,
      status: row.status,
      customerNote: row.customer_note,
      customerId: row.customer_id,
      deliveryLongitude: row.delivery_longitude ? Number(row.delivery_longitude) : null,
      deliveryLatitude: row.delivery_latitude ? Number(row.delivery_latitude) : null,
      createdAt: row.created_at
    };

    res.json(formattedOrder);
  } catch (error) {
    console.error('Error fetching order by ID:', error.message);
    res.status(500).json({ error: error.message });
  }
};

// Get all orders (supports filtering by vendorId)
const getOrders = async (req, res) => {
  try {
    const { vendorId } = req.query;
    let query = 'SELECT * FROM orders';
    const params = [];

    if (vendorId) {
      query += ' WHERE vendor_id = $1';
      params.push(vendorId);
    }
    query += ' ORDER BY created_at DESC;';

    const result = await pool.query(query, params);
    const formattedOrders = result.rows.map(row => ({
      _id: row.id,
      vendor: row.vendor_id,
      vendorName: row.vendor_name,
      customerName: row.customer_name,
      customerPhone: row.customer_phone,
      deliveryAddress: row.delivery_address,
      items: row.items,
      totalAmount: row.total_amount,
      status: row.status,
      customerNote: row.customer_note,
      customerId: row.customer_id,
      deliveryLongitude: row.delivery_longitude ? Number(row.delivery_longitude) : null,
      deliveryLatitude: row.delivery_latitude ? Number(row.delivery_latitude) : null,
      createdAt: row.created_at
    }));

    res.json(formattedOrders);
  } catch (error) {
    console.error('Error fetching orders:', error.message);
    res.status(500).json({ error: error.message });
  }
};

// Update order status
const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const query = `
      UPDATE orders 
      SET status = $1, updated_at = now() 
      WHERE id = $2 
      RETURNING *;
    `;
    const result = await pool.query(query, [status, req.params.id]);

    if (!result.rows.length) {
      return res.status(404).json({ error: 'Không tìm thấy đơn hàng' });
    }

    const row = result.rows[0];
    const formattedOrder = {
      _id: row.id,
      vendor: row.vendor_id,
      vendorName: row.vendor_name,
      customerName: row.customer_name,
      customerPhone: row.customer_phone,
      deliveryAddress: row.delivery_address,
      items: row.items,
      totalAmount: row.total_amount,
      status: row.status,
      customerNote: row.customer_note,
      customerId: row.customer_id,
      deliveryLongitude: row.delivery_longitude ? Number(row.delivery_longitude) : null,
      deliveryLatitude: row.delivery_latitude ? Number(row.delivery_latitude) : null,
      createdAt: row.created_at
    };

    res.json(formattedOrder);
  } catch (error) {
    console.error('Error updating order status:', error.message);
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  createOrder,
  getOrderById,
  getOrders,
  updateOrderStatus
};
