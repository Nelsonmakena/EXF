import express from "express";
import { pool } from "../../Db.js";
import { validateRequest } from "../utilsjs";

// getting all products
export const getAllProducts = async (req, res) => {
  try {
    const products = await pool.query("SELECT * FROM Products ");
    res.status(201).json({ success: true, data: products.rows });
  } catch (error) {
    console.log(error.message);
    res
      .status(500)
      .json({ success: false, messsage: "product list cannot be displayed" });
  }
};

///adding new inventory
export const newInventory = async (product_id) => {
  if (!product_id) {
    return console.log("invalid product id ");
  }
  try {
    const newInv = await pool.query(
      "INSERT INTO inventory (product_id) VALUES ($1) RETURNING *",
      [product_id],
    );
    if (newInv.rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: "inventory of product cant be added ",
      });
    }
  } catch (error) {
    console.log(error.message);
    res
      .status(500)
      .json({ success: false, messsage: "new inventory item cannot be added" });
  }
};
// adding items  post method

export const addProduct = async (req, res) => {
  const {
    product_name,
    product_price,
    product_description,
    product_discount,
    product_image,
    product_category,
  } = req.body;

  const validation = validateRequest({
    product_name,
    product_price,
    product_description,
    product_discount,
    product_image,
    product_category,
  });

  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      message: `Please provide all required fields  ${validation.missingFields}`,
    });
  }

  try {
    const newProduct = await pool.query(
      "INSERT  INTO products( product_name,product_price,product_description, product_discount,product_image,product_category )  VALUES ($1,$2,$3,$4,$5,$6) RETURNING *",
      [
        product_name,
        product_price,
        product_description,
        product_discount,
        product_image,
        product_category,
      ],
    );
    if (newProduct.rows.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "product cant be added" });
    }
    await newInventory(newProduct.rows[0].product_id);
    res
      .status(201)
      .json({ success: true, message: "product added successfully" });
  } catch (error) {
    console.log(error.message);
    res
      .status(500)
      .json({ success: false, message: "product cannot be added" });
  }
};

/// update a product
export const updateProduct = async (req, res) => {
  const { productId } = req.params;
  const {
    product_name,
    product_price,
    product_description,
    product_discount,
    product_image,
    product_category,
  } = req.body;

  const validation = validateRequest({
    product_name,
    product_price,
    product_description,
    product_discount,
    product_image,
    product_category,
  });

  if (!validation.isValid || !productId) {
    return res.status(400).json({
      success: false,
      message: !productId
        ? " product id missing"
        : `Please provide all required fields  ${validation.missingFields}`,
    });
  }

  try {
    const updatedProduct = await pool.query(
      "UPDATE products SET product_name = $1, product_price = $2, product_description = $3, product_discount = $4, product_category = $5, product_image = $6 WHERE product_id = $7 RETURNING *",
      [
        product_name,
        product_price,
        product_description,
        product_discount,
        product_category,
        product_image,
        productId,
      ],
    );
    if (updatedProduct.rows.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "product not found " });
    }
    res
      .status(200)
      .json({ success: true, message: "success product updated successfully" });
  } catch (error) {
    console.log(error.message);
    res
      .status(500)
      .json({ success: false, message: "product cannot be updated" });
  }
};

//deleting
export const deleteProduct = async (req, res) => {
  const { product_id } = req.params;
  if (!product_id) {
    return res.status(400).json({ message: "invalid product id " });
  }
  try {
    const removeProduct = await pool.query(
      "DELETE FROM products WHERE product_id = $1 RETURNING *",
      [product_id],
    );
    if (removeProduct.rows.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "product not found " });
    }
    res.status(200).json({
      success: true,
      message: "product deleted successfully",
    });
  } catch (error) {
    console.log(error.message);
    res
      .status(500)
      .json({ success: false, message: "product cannot be deleted" });
  }
};

//adding a stock

export const addStock = async (req, res) => {
  const { inventory_id, stock, supplier } = req.body;

  const validation = validateRequest({
    inventory_id,
    stock,
    supplier,
  });

  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      message: `Please provide all required fields  ${validation.missingFields}`,
    });
  }

  try {
    const newStock = await pool.query(
      "INSERT INTO stock (inventory_id,stock,supplier ) VALUES ($1,$2,$3) RETURNING *",
      [inventory_id, stock, supplier],
    );
    if (newStock.rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: "stock cant be added",
      });
    }
    res.status(200).json({
      success: true,
      message: "newStock added ",
      data: newStock.rows,
    });
  } catch (error) {
    console.log(error.message);
    res
      .status(500)
      .json({ success: false, message: "new stock cannot be added" });
  }
};

// fetch product stock

export const productInventory = async (req, res) => {
  try {
    const inventory = await pool.query(
      "SELECT inventory.* , stock_id ,stock,product_name,product_image,product_price FROM inventory LEFT JOIN stock ON inventory.inventory_id = stock.inventory_id JOIN products ON products.product_id=inventory.product_id",
    );

    const results = inventory.rows.reduce((acc, item) => {
      let findInventory = acc.find(
        (inventory) => inventory.inventory_id === item.inventory_id,
      );
      if (!findInventory) {
        findInventory = {
          inventory_id: item.inventory_id,
          product_name: item.product_name,
          product_image: item.product_image,
          sell_price: item.product_price,
          stock: 0,
          stockValue: 0,
        };
        acc.push(findInventory);
      }
      if (!item.stock) {
        return acc;
      }
      findInventory.stock += item.stock;
      findInventory.stockValue =
        findInventory.stock * Number(item.product_price);

      return acc;
    }, []);

    res.status(200).json({
      success: true,
      data: results,
    });
  } catch (error) {
    console.log(error.message);
    res.status(500).json({
      success: false,
      message: "product list inventory cannot be displayed",
    });
  }
};

//single product invtrory info
export const SingleProductInventory = async (req, res) => {
  const { inventory_id } = req.params;
  if (!inventory_id) {
    return res
      .status(400)
      .json({ success: false, message: "invalid inventory id" });
  }

  try {
    const inventory = await pool.query(
      "SELECT * FROM stock JOIN inventory ON inventory.inventory_id = stock.inventory_id JOIN products ON products.product_id=inventory.product_id WHERE stock.inventory_id =$1",
      [inventory_id],
    );

    res.status(200).json({
      success: true,
      data: inventory.rows,
    });
  } catch (error) {
    console.log(error.message);
    res
      .status(500)
      .json({ success: false, message: "info cannot be displayed" });
  }
};
