import express from "express";
import { pool } from "../../Db.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { ENV } from "../../env.js";
import { validateRequest } from "../utilsjs";

const salt = bcrypt.genSaltSync(10);

// adding a new user client

export const addUser = async (req, res, next) => {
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
    const findAccountRole = await client.query("SELECT account_role_id FROM account_roles WHERE role_name = $1", [
      "client",
    ]);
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
    return next(error);
  } finally {
    client.release();
  }
};

///new worker

export const addWorker = async (req, res, next) => {
  const { email, role_id, position } = req.body;
  const validation = validateRequest({
    email,
    role_id,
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
    const findAccountRoleId = await client.query("SELECT * FROM account_roles a WHERE a.role_name=$1 ", ["employee"]);
    if (findAccountRoleId.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(500).json({ success: false, message: "account role not found" });
    }

    const newAccount = await client.query(
      "INSERT INTO accounts (password_hash ,email, account_role_id) VALUES ($1,$2,$3) RETURNING account_id ",
      [password_hash, email, findAccountRoleId.rows[0].account_role_id],
    );

    if (newAccount.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(400).json({ success: false, message: " new account cannot be created" });
    }

    const accountId = newAccount.rows[0].account_id;
    const newEmployee = await client.query("INSERT INTO employee (account_id , role_id,position ) VALUES ($1,$2,$3)", [
      accountId,
      role_id,
      position,
    ]);
    await client.query("COMMIT");
    res.status(200).json({ success: true, message: " account created " });
  } catch (error) {
    await client.query("ROLLBACK");
    console.log(error.message);
    return next(error);
  } finally {
    client.release();
  }
};

// new admin

export const newAdmin = async (req, res, next) => {
  const { email, role_id } = req.body;
  const validation = validateRequest({
    email,
    role_id,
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
    const findAccountRoleId = await client.query("SELECT * FROM account_roles a WHERE a.role_name=$1 ", ["employee"]);
    if (findAccountRoleId.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(500).json({ success: false, message: "account role not found" });
    }

    const newAccount = await client.query(
      "INSERT INTO accounts (password_hash ,email, account_role_id) VALUES ($1,$2,$3) RETURNING account_id ",
      [password_hash, email, findAccountRoleId.rows[0].account_role_id],
    );
    if (newAccount.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(500).json({ success: false, message: " new account cannot be created" });
    }
    const accountId = newAccount.rows[0].account_id;
    const newEmployee = await client.query("INSERT INTO employee (account_id , role_id) VALUES ($1,$2)", [
      accountId,
      role_id,
    ]);
    await client.query("COMMIT");
    res.status(200).json({ success: true, message: " account created " });
  } catch (error) {
    await client.query("ROLLBACK");
    console.log(error.message);
    return next(error);
  } finally {
    client.release();
  }
};

// client  login

export const login = async (req, res) => {
  const { email, password } = req.body;

  const validation = validateRequest({ email, password });

  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      message: `Please provide all required fields ${validation.missingFields}`,
    });
  }

  const response = await pool.query(
    `SELECT
       a.email,
       a.password_hash,
       a.account_id,
       a.first_time_login,
       a.is_active,
       a.failed_login_attempts,
       a.locked_until,
       c.first_name,
       c.last_name,
       c.client_id,
       r.role_name
     FROM accounts a
     JOIN client c ON c.account_id = a.account_id
     JOIN account_roles r ON r.account_role_id = a.account_role_id
     WHERE a.email = $1`,
    [email],
  );

  const user = response.rows[0];

  // 1. Check account
  if (response.rows.length === 0 || !user.is_active) {
    return res.status(401).json({
      success: false,
      message: "Invalid email or password",
    });
  }

  // 2. Check active lockout
  if (user.locked_until && new Date(user.locked_until) > new Date()) {
    return res.status(429).json({
      success: false,
      message: "Account temporarily locked. Try again later.",
      lockedUntil: user.locked_until,
    });
  }

  // 3. Reset expired lockout
  if (user.locked_until && new Date(user.locked_until) <= new Date()) {
    await pool.query(
      `UPDATE accounts
       SET failed_login_attempts = 0,
           locked_until = NULL
       WHERE account_id = $1
       AND locked_until <= NOW()`,
      [user.account_id],
    );

    user.failed_login_attempts = 0;
    user.locked_until = null;
  }

  // 4. Check password
  const passwordMatch = bcrypt.compareSync(password, user.password_hash);

  // 5. Handle incorrect password
  if (!passwordMatch) {
    const lockout = await pool.query(
      `UPDATE accounts
       SET
         failed_login_attempts = failed_login_attempts + 1,
         locked_until = CASE
           WHEN failed_login_attempts + 1 >= 5
           THEN NOW() + INTERVAL '15 minutes'
           ELSE NULL
         END
       WHERE account_id = $1
       RETURNING failed_login_attempts, locked_until`,
      [user.account_id],
    );

    const attempts = lockout.rows[0].failed_login_attempts;
    const lockedUntil = lockout.rows[0].locked_until;

    return res.status(401).json({
      success: false,
      message: attempts >= 5 ? "Too many failed attempts. Account temporarily locked." : "Invalid email or password",
      attempts,
      lockedUntil,
    });
  }

  // 6. Reset attempts after successful login
  const reset = await pool.query(
    `UPDATE accounts
     SET failed_login_attempts = 0,
         locked_until = NULL
     WHERE account_id = $1
     AND (locked_until IS NULL OR locked_until <= NOW())
     RETURNING account_id`,
    [user.account_id],
  );

  if (reset.rows.length === 0) {
    return res.status(429).json({
      success: false,
      message: "Account temporarily locked. Try again later.",
    });
  }

  // 7. Prepare user information
  const info = {
    account_id: user.account_id,
    first_time_login: user.first_time_login,
    role: user.role_name,
    client_id: user.client_id,
    first_name: user.first_name,
    last_name: user.last_name,
  };

  // 8. Generate JWT
  const accessToken = jwt.sign(info, ENV.JWT_SECRET_KEY, {
    expiresIn: "60m",
  });

  res.cookie("token", accessToken, {
    httpOnly: true,
    secure: false,
  });

  return res.status(200).json({
    success: true,
    message: "logged in successfully",
    data: info,
  });
};

//employee login

export const workerLogin = async (req, res) => {
  const { email, password } = req.body;

  const validation = validateRequest({
    email,
    password,
  });

  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      message: `Please provide all required fields ${validation.missingFields}`,
    });
  }

  const response = await pool.query(
    `SELECT
       a.email,
       a.password_hash,
       a.account_id,
       e.first_name,
       e.last_name,
       e.employee_id,
       a.first_time_login,
       a.is_active,
       r.role_name AS employee_role,
       ar.role_name,
       a.failed_login_attempts,
       a.locked_until
     FROM accounts a
     JOIN employee e ON e.account_id = a.account_id
     JOIN account_roles ar ON ar.account_role_id = a.account_role_id
     JOIN roles r ON r.role_id = e.role_id
     WHERE a.email = $1`,
    [email],
  );

  const user = response.rows[0];

  // 1. Check account existence and active status
  if (response.rows.length === 0 || !user.is_active) {
    return res.status(401).json({
      success: false,
      message: "Invalid email or password",
    });
  }

  // 2. Check whether account is currently locked
  if (user.locked_until && new Date(user.locked_until) > new Date()) {
    return res.status(429).json({
      success: false,
      message: "Account temporarily locked. Try again later.",
      lockedUntil: user.locked_until,
    });
  }

  // 3. Reset expired lockout
  if (user.locked_until && new Date(user.locked_until) <= new Date()) {
    await pool.query(
      `UPDATE accounts
       SET failed_login_attempts = 0,
           locked_until = NULL
       WHERE account_id = $1
       AND locked_until <= NOW()`,
      [user.account_id],
    );

    user.failed_login_attempts = 0;
    user.locked_until = null;
  }

  // 4. Compare password
  const passwordMatch = bcrypt.compareSync(password, user.password_hash);

  // 5. Handle incorrect password
  if (!passwordMatch) {
    const lockout = await pool.query(
      `UPDATE accounts
       SET
         failed_login_attempts = failed_login_attempts + 1,
         locked_until = CASE
           WHEN failed_login_attempts + 1 >= 5
           THEN NOW() + INTERVAL '15 minutes'
           ELSE NULL
         END
       WHERE account_id = $1
       RETURNING failed_login_attempts, locked_until`,
      [user.account_id],
    );

    const attempts = lockout.rows[0].failed_login_attempts;
    const lockedUntil = lockout.rows[0].locked_until;

    return res.status(401).json({
      success: false,
      message: attempts >= 5 ? "Too many failed attempts. Account temporarily locked." : "Invalid email or password",
      attempts,
      lockedUntil,
    });
  }

  // 6. Reset attempts after successful password comparison
  const reset = await pool.query(
    `UPDATE accounts
     SET failed_login_attempts = 0,
         locked_until = NULL
     WHERE account_id = $1
     AND (locked_until IS NULL OR locked_until <= NOW())
     RETURNING account_id`,
    [user.account_id],
  );

  if (reset.rows.length === 0) {
    return res.status(429).json({
      success: false,
      message: "Account temporarily locked. Try again later.",
    });
  }

  // 7. Prepare user information
  const info = {
    account_id: user.account_id,
    first_time_login: user.first_time_login,
    role: user.role_name,
    employee_role: user.employee_role,
    employee_id: user.employee_id,
    first_name: user.first_name,
    last_name: user.last_name,
  };

  // 8. Generate JWT
  const accessToken = jwt.sign(info, ENV.JWT_SECRET_KEY, {
    expiresIn: "3hr",
  });

  res.cookie("token", accessToken, {
    httpOnly: true,
    secure: false,
  });

  return res.status(200).json({
    success: true,
    message: "logged in successfully",
    data: info,
  });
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
      message: `Please provide all required fields ${validation.missingFields}`,
    });
  }

  const response = await pool.query(
    `SELECT
       admin_id,
       username,
       password_hash,
       failed_login_attempts,
       locked_until
     FROM admin
     WHERE username = $1`,
    [username],
  );

  const user = response.rows[0];

  // 1. Check account existence
  if (response.rows.length === 0) {
    return res.status(401).json({
      success: false,
      message: "Invalid username or password",
    });
  }

  // 2. Check active lockout
  if (user.locked_until && new Date(user.locked_until) > new Date()) {
    return res.status(429).json({
      success: false,
      message: "Account temporarily locked. Try again later.",
      lockedUntil: user.locked_until,
    });
  }

  // 3. Reset expired lockout
  if (user.locked_until && new Date(user.locked_until) <= new Date()) {
    await pool.query(
      `UPDATE admin
       SET failed_login_attempts = 0,
           locked_until = NULL
       WHERE admin_id = $1
       AND locked_until <= NOW()`,
      [user.admin_id],
    );

    user.failed_login_attempts = 0;
    user.locked_until = null;
  }

  // 4. Check password
  const passwordMatch = bcrypt.compareSync(password, user.password_hash);

  // 5. Handle incorrect password
  if (!passwordMatch) {
    const lockout = await pool.query(
      `UPDATE admin
       SET
         failed_login_attempts = failed_login_attempts + 1,
         locked_until = CASE
           WHEN failed_login_attempts + 1 >= 5
           THEN NOW() + INTERVAL '15 minutes'
           ELSE NULL
         END
       WHERE admin_id = $1
       RETURNING failed_login_attempts, locked_until`,
      [user.admin_id],
    );

    const attempts = lockout.rows[0].failed_login_attempts;
    const lockedUntil = lockout.rows[0].locked_until;

    return res.status(401).json({
      success: false,
      message: attempts >= 5 ? "Too many failed attempts. Account temporarily locked." : "Invalid username or password",
      attempts,
      lockedUntil,
    });
  }

  // 6. Reset attempts after successful login
  const reset = await pool.query(
    `UPDATE admin
     SET failed_login_attempts = 0,
         locked_until = NULL
     WHERE admin_id = $1
     AND (locked_until IS NULL OR locked_until <= NOW())
     RETURNING admin_id`,
    [user.admin_id],
  );

  if (reset.rows.length === 0) {
    return res.status(429).json({
      success: false,
      message: "Account temporarily locked. Try again later.",
    });
  }

  // 7. Generate JWT
  const accessToken = jwt.sign(
    {
      admin_id: user.admin_id,
      role: "super_admin",
    },
    ENV.JWT_SECRET_KEY,
    { expiresIn: "3hr" },
  );

  res.cookie("token", accessToken, {
    httpOnly: true,
    secure: false,
  });

  return res.status(200).json({
    success: true,
    message: "logged in successfully",
  });
};

// login out
export const logOut = async (req, res) => {
  res.clearCookie("token").json({ success: true, message: "logged out " });
};
