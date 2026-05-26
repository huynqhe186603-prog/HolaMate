const express = require('express');
const router = express.Router();
const {
  createOrder,
  getOrderById,
  getOrders,
  updateOrderStatus
} = require('../controllers/orderController');
const { optionalProtect } = require('../middleware/auth');

router.post('/', optionalProtect, createOrder);
router.get('/', getOrders);
router.get('/:id', getOrderById);
router.put('/:id/status', updateOrderStatus);

module.exports = router;
