var express = require('express');
var router = express.Router();
let inventorySchema = require('../schemas/inventories')

// GET all inventories (join with product)
// /api/v1/inventories
router.get('/', async function (req, res, next) {
  try {
    let data = await inventorySchema.find({}).populate({
      path: 'product',
      select: 'title slug price description images'
    })
    res.status(200).send(data);
  } catch (error) {
    res.status(500).send({ message: error.message });
  }
});

// GET inventory by ID (join with product)
// /api/v1/inventories/:id
router.get('/:id', async function (req, res, next) {
  try {
    let result = await inventorySchema.findById(req.params.id).populate({
      path: 'product',
      select: 'title slug price description images'
    });
    if (result) {
      res.status(200).send(result)
    } else {
      res.status(404).send({ message: "Inventory not found" })
    }
  } catch (error) {
    res.status(404).send({ message: "Inventory not found" })
  }
});

// POST add_stock - increase stock by quantity
// /api/v1/inventories/add_stock
router.post('/add_stock', async function (req, res, next) {
  try {
    let { product, quantity } = req.body;
    if (!product || !quantity || quantity <= 0) {
      return res.status(400).send({ message: "product and quantity (> 0) are required" });
    }
    let result = await inventorySchema.findOneAndUpdate(
      { product: product },
      { $inc: { stock: quantity } },
      { new: true }
    ).populate({ path: 'product', select: 'title slug price' });
    if (result) {
      res.status(200).send(result)
    } else {
      res.status(404).send({ message: "Inventory not found for this product" })
    }
  } catch (error) {
    res.status(500).send({ message: error.message })
  }
});

// POST remove_stock - decrease stock by quantity
// /api/v1/inventories/remove_stock
router.post('/remove_stock', async function (req, res, next) {
  try {
    let { product, quantity } = req.body;
    if (!product || !quantity || quantity <= 0) {
      return res.status(400).send({ message: "product and quantity (> 0) are required" });
    }
    let inventory = await inventorySchema.findOne({ product: product });
    if (!inventory) {
      return res.status(404).send({ message: "Inventory not found for this product" });
    }
    if (inventory.stock < quantity) {
      return res.status(400).send({ message: "Not enough stock to remove" });
    }
    let result = await inventorySchema.findOneAndUpdate(
      { product: product },
      { $inc: { stock: -quantity } },
      { new: true }
    ).populate({ path: 'product', select: 'title slug price' });
    res.status(200).send(result);
  } catch (error) {
    res.status(500).send({ message: error.message })
  }
});

// POST reservation - decrease stock, increase reserved
// /api/v1/inventories/reservation
router.post('/reservation', async function (req, res, next) {
  try {
    let { product, quantity } = req.body;
    if (!product || !quantity || quantity <= 0) {
      return res.status(400).send({ message: "product and quantity (> 0) are required" });
    }
    let inventory = await inventorySchema.findOne({ product: product });
    if (!inventory) {
      return res.status(404).send({ message: "Inventory not found for this product" });
    }
    if (inventory.stock < quantity) {
      return res.status(400).send({ message: "Not enough stock to reserve" });
    }
    let result = await inventorySchema.findOneAndUpdate(
      { product: product },
      { $inc: { stock: -quantity, reserved: quantity } },
      { new: true }
    ).populate({ path: 'product', select: 'title slug price' });
    res.status(200).send(result);
  } catch (error) {
    res.status(500).send({ message: error.message })
  }
});

// POST sold - decrease reserved, increase soldCount
// /api/v1/inventories/sold
router.post('/sold', async function (req, res, next) {
  try {
    let { product, quantity } = req.body;
    if (!product || !quantity || quantity <= 0) {
      return res.status(400).send({ message: "product and quantity (> 0) are required" });
    }
    let inventory = await inventorySchema.findOne({ product: product });
    if (!inventory) {
      return res.status(404).send({ message: "Inventory not found for this product" });
    }
    if (inventory.reserved < quantity) {
      return res.status(400).send({ message: "Not enough reserved to mark as sold" });
    }
    let result = await inventorySchema.findOneAndUpdate(
      { product: product },
      { $inc: { reserved: -quantity, soldCount: quantity } },
      { new: true }
    ).populate({ path: 'product', select: 'title slug price' });
    res.status(200).send(result);
  } catch (error) {
    res.status(500).send({ message: error.message })
  }
});

module.exports = router;
