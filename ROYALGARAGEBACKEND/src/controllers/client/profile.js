import express from "express";
import { pool } from "../../../Db.js";
import bcrypt from "bcryptjs";
import { validateRequest } from "../../utilsjs";

const salt = bcrypt.genSaltSync(10);

//view profile data
export const profileData = async (req, res) => {
  const { client_id } = req.userinfo;
  try {
    const clientdata = await pool.query(
      `SELECT
       ac.email, first_name, second_name,last_name,phone_number,county ,city,street , id, c.client_id 
      FROM client c
      LEFT JOIN address a  ON a.client_id = c.client_id 
      LEFT JOIN accounts ac ON ac.account_id = c.account_id
       WHERE c.client_id = $1 `,
      [client_id],
    );

    const results = clientdata.rows.reduce((acc, item) => {
      if (!acc.client_id) {
        acc.client_id = item.client_id;
        acc.client_info = {
          first_name: item.first_name,
          second_name: item.second_name,
          last_name: item.last_name,
          phone_number: item.phone_number,
          email: item.email,
          address: [],
        };
      }
      if (!item.id) {
        return acc;
      }

      if (acc.client_id === item.client_id) {
        acc.client_info.address.push({
          address_id: item.id,
          county: item.county,
          city: item.city,
          street: item.street,
        });
      }
      return acc;
    }, {});

    res.status(200).json({ success: true, data: results });
  } catch (error) {
    console.log(error.message);
    res
      .status(500)
      .json({ success: false, message: "profile info cannot be dispalyed" });
  }
};

// update profile data

export const updateProfile = async (req, res) => {
  const { client_id } = req.userinfo;

  const { first_name, second_name, last_name, phone_number, email } = req.body;
  const validation = validateRequest({
    first_name,
    second_name,
    last_name,
    phone_number,
    email,
  });

  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      message: `Please provide all required fields  ${validation.missingFields}`,
    });
  }

  try {
    const updatedprofile = await pool.query(
      `INSERT INTO client 
      (first_name,second_name,last_name, email, phonenumber )
       values($1,$2,$3,$4,$5)
       WHERE client.client_id = $6 RETURNING *`,
      [first_name, second_name, last_name, email, phone_number, client_id],
    );
    res
      .status(200)
      .json({ success: true, message: "profile updated successfully" });
  } catch (error) {
    console.log(error.message);
    res
      .status(500)
      .json({ success: false, message: "profile cannot be updated " });
  }
};

// adding address info
export const newAddress = async (req, res) => {
  const { county, city, street } = req.body;
  const { client_id } = req.userinfo;
  const validation = validateRequest({
    county,
    city,
    street,
  });

  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      message: `Please provide all required fields  ${validation.missingFields}`,
    });
  }

  try {
    const AddressExists = await pool.query(
      "SELECT * FROM address WHERE client_id=$1 AND county=$2 AND city =$3 AND street =$4 ",
      [client_id, county, city, street],
    );
    if (AddressExists.rows.length > 0) {
      return res
        .status(400)
        .json({ success: false, message: "address already exists" });
    }
    const address = await pool.query(
      "INSERT INTO  address (county ,city, street,client_id)  VALUES ($1,$2,$3,$4) RETURNING * ",
      [county, city, street, client_id],
    );
    res
      .status(200)
      .json({ success: true, message: "address added  successfully" });
  } catch (error) {
    console.log(error.message);
    res
      .status(500)
      .json({ success: false, message: "new address cannot be added" });
  }
};
