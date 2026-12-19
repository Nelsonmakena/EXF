import express from "express";
import { pool } from "../../Db.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { ENV } from "../../env.js";
import { validateRequest } from "../utilsjs";

const salt = bcrypt.genSaltSync(10);

// adding a new user client

export const addUser = async (req, res) => {
  const { first_name, second_name, last_name, email, phone_number, password } = req.body;

  const validation = validateRequest({
    first_name,
    second_name,
    last_name,
    email,
    phone_number,
    password,
  });

  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      message: `Please provide all required fields ${validation.missingFields}`,
    });
  }

  const hashPassword = bcrypt.hashSync(password, salt);
  const client = await pool.connect();

  /// adding the user to the db
  try {
    await client.query("BEGIN");
    const findAccountRole = await client.query(
      "SELECT account_role_id FROM account_roles WHERE role_name = $1",
      ["client"],
    );
    //create first the account
    const newAccount = await client.query(
      "INSERT INTO accounts (password_hash , email,account_role_id) VALUES ($1,$2,$3)  RETURNING *",
      [hashPassword, email, findAccountRole.rows[0].account_role_id],
    );
    if (newAccount.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(400).json({ success: false, message: " new account cannot be created" });
    }

    const accountId = newAccount.rows[0].account_id;

    // now adding the client info

    await client.query(
      "INSERT INTO client (first_name,second_name,last_name, phone_number,account_id) values($1,$2,$3,$4,$5)",
      [first_name, second_name, last_name, phone_number, accountId],
    );

    await client.query("COMMIT");
    res.status(200).json({ success: true, message: "registration complete" });
  } catch (error) {
    await client.query("ROLLBACK");
    console.log(error.message);
    res.status(500).json({ success: false, message: "account could not be created " });
  } finally {
    client.release();
  }
};

///new worker

export const addWorker = async (req, res) => {
  const { email, role_id, account_role_id, position } = req.body;
  const validation = validateRequest({
    email,
    role_id,
    account_role_id,
    position,
  });

  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      message: `Please provide all required fields  ${validation.missingFields}`,
    });
  }
  const password = ENV.DEFAULT_PASSWORD;
  const password_hash = bcrypt.hashSync(password, salt);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const newAccount = await client.query(
      "INSERT INTO accounts (password_hash ,email, account_role_id) VALUES ($1,$2,$3) RETURNING account_id ",
      [password_hash, email, account_role_id],
    );

    if (newAccount.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(400).json({ success: false, message: " new account cannot be created" });
    }

    const accountId = newAccount.rows[0].account_id;
    const newEmployee = await client.query(
      "INSERT INTO employee (account_id , role_id,position ) VALUES ($1,$2,$3)",
      [accountId, role_id, position],
    );
    await client.query("COMMIT");
    res.status(200).json({ success: true, message: " account created " });
  } catch (error) {
    await client.query("ROLLBACK");
    console.log(error.message);
    res.status(500).json({ success: false, message: "account could not be created " });
  } finally {
    client.release();
  }
};

// new admin

export const newAdmin = async (req, res) => {
  const { email, role_id, account_role } = req.body;
  const validation = validateRequest({
    email,
    role_id,
    account_role,
  });

  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      message: `Please provide all required fields  ${validation.missingFields}`,
    });
  }
  const password = ENV.DEFAULT_PASSWORD;
  const password_hash = bcrypt.hashSync(password, salt);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const newAccount = await client.query(
      "INSERT INTO accounts (password_hash ,email, account_role_id) VALUES ($1,$2,$3) RETURNING account_id ",
      [password_hash, email, account_role],
    );
    if (newAccount.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(400).json({ success: false, message: " new account cannot be created" });
    }
    const accountId = newAccount.rows[0].account_id;
    const newEmployee = await client.query(
      "INSERT INTO employee (account_id , role_id) VALUES ($1,$2)",
      [accountId, role_id],
    );
    await client.query("COMMIT");
    res.status(200).json({ success: true, message: " account created " });
  } catch (error) {
    await client.query("ROLLBACK");
    console.log(error.message);
    res.status(500).json({ success: false, message: "account could not be created " });
  } finally {
    client.release();
  }
};

// client  login
export const login = async (req, res) => {
  const { email, password } = req.body;
  const validation = validateRequest({
    email,
    password,
  });

  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      message: `Please provide all required fields  ${validation.missingFields}`,
    });
  }

  try {
    const response = await pool.query(
      `SELECT a.email ,a.password_hash,a.account_id,c.first_name,c.last_name, c.client_id ,a.first_time_login, a.is_active ,r.role_name
      FROM accounts a
       JOIN client c ON c.account_id =a.account_id 
        JOIN account_roles r ON r.account_role_id = a.account_role_id
      WHERE a.email= $1 `,
      [email],
    );

    const user = response.rows[0];

    if (
      !response.rows.length == 0 ||
      !user.is_active ||
      !bcrypt.compareSync(password, user.password_hash)
    ) {
      return res.status(400).json({
        success: false,
        message: "wrong info try again ",
      });
    }

    const info = {
      account_id: user.account_id,
      first_time_login: user.first_time_login,
      role: user.role_name,
      client_id: user.client_id,
      first_name: user.first_name,
      last_name: user.last_name,
    };
    /// creating user token
    const accessToken = jwt.sign(info, ENV.JWT_SECRET_KEY, {
      expiresIn: "60m",
    });

    res.cookie("token", accessToken, { httpOnly: true, secure: false });
    res.status(200).json({
      success: true,
      message: "logged in successfully",
      data: info,
    });
  } catch (error) {
    console.log(error.message);
    res.status(500).json({ success: false, message: "server error" });
  }
};

export const workerLogin = async (req, res) => {
  const { email, password } = req.body;
  const validation = validateRequest({
    email,
    password,
  });

  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      message: `Please provide all required fields  ${validation.missingFields}`,
    });
  }
  try {
    const response = await pool.query(
      `SELECT a.email ,a.password_hash,a.account_id,e.first_name,e.last_name, e.employee_id ,a.first_time_login , a.is_active,r.role_name AS employee_role,ar.role_name
      FROM accounts a
       JOIN employee e ON e.account_id =a.account_id 
        JOIN account_roles ar ON ar.account_role_id = a.account_role_id
        JOIN roles r ON r.role_id = e.role_id 
      WHERE a.email= $1 `,
      [email],
    );

    const user = response.rows[0];

    if (
      !bcrypt.compareSync(password, user.password_hash) ||
      !user.is_active ||
      !response.rows.length == 0
    ) {
      return res.status(400).json({
        success: false,
        message: "wrong info try again ",
      });
    }

    const info = {
      account_id: user.account_id,
      first_time_login: user.first_time_login,
      role: user.role_name,
      employee_role: user.employee_role,
      employee_id: user.employee_id,
      first_name: user.first_name,
      last_name: user.last_name,
    };
    /// creating user token
    const accessToken = jwt.sign(info, ENV.JWT_SECRET_KEY, {
      expiresIn: "3hr",
    });

    res.cookie("token", accessToken, { httpOnly: true, secure: false });

    res.status(200).json({
      success: true,
      message: "logged in successfully",
      data: info,
    });
  } catch (error) {
    console.log(error.message);
    res.status(500).json({ success: false, message: "cannot login try again " });
  }
};

// super admin login
export const admin = async (req, res) => {
  const { username, password } = req.body;

  const validation = validateRequest({
    username,
    password,
  });

  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      message: `Please provide all required fields  ${validation.missingFields}`,
    });
  }
  try {
    const existingAdmin = await pool.query("SELECT * FROM admin WHERE username= $1 ", [username]);

    if (
      existingAdmin.rows.length == 0 ||
      !bcrypt.compareSync(password, existingAdmin.rows[0].password_hash)
    ) {
      return res.status(400).json({
        success: false,
        message: "username or password is incorrect",
      });
    }

    const accessToken = jwt.sign(
      {
        admin_id: existingAdmin.rows[0].admin_id,
        role: "super_admin",
      },
      ENV.JWT_SECRET_KEY,
      { expiresIn: "3hr" },
    );
    res.cookie("token", accessToken, { httpOnly: true, secure: false });
    res.status(200).json({
      success: true,
      message: "logged in successfully",
    });
  } catch (error) {
    console.log(error.message);
    res.status(500).json({ success: false, message: "server error" });
  }
};

// login out
export const logOut = async (req, res) => {
  res.clearCookie("token").json({ success: true, message: "logged out " });
};
