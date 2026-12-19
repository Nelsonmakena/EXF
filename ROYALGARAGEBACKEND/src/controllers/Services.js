import { pool } from "../../Db.js";
import { validateRequest } from "../utilsjs";

export const getServicesCategories = async (req, res) => {
  try {
    const response = await pool.query("SELECT * FROM service_categories ");
    res.status(200).json({ success: "true", data: response.rows });
  } catch (error) {
    console.log(error.message);
    res
      .status(500)
      .json({ success: false, message: "list cannot be displayed" });
  }
};

// service list
export const getServices = async (req, res) => {
  try {
    const services = await pool.query(
      "SELECT * FROM services ORDER BY service_name ASC ",
    );
    res.status(200).json({ success: true, data: services.rows });
  } catch (error) {
    console.log(error.message);
    res
      .status(500)
      .json({ success: false, message: "service list cant be displayed " });
  }
};

//protected route only admin privileges
export const addService = async (req, res) => {
  const {
    service_name,
    service_price,
    service_description,
    service_discount,
    service_category_id,
    service_image,
  } = req.body;

  const validation = validateRequest({
    service_name,
    service_price,
    service_description,
    service_discount,
    service_category_id,
    service_image,
  });

  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      message: `Please provide all required fields  ${validation.missingFields}`,
    });
  }
  try {
    const newService = await pool.query(
      "INSERT INTO services (service_name , service_price , service_description , service_discount , service_category_id ,service_image  )  VALUES ($1,$2,$3,$4,$5,$6) RETURNING *   ",
      [
        service_name,
        service_price,
        service_description,
        service_discount,
        service_category_id,
        service_image,
      ],
    );
    if (newService.rows.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "service cant be added" });
    }
    res
      .status(200)
      .json({ success: true, message: "service added successfully " });
  } catch (error) {
    console.log(error.message);

    res
      .status(500)
      .json({ success: false, message: "service cannot be added " });
  }
};

export const updateService = async (req, res) => {
  const { service_id } = req.params;
  const {
    service_name,
    service_price,
    service_description,
    service_discount,
    service_category_id,
    service_image,
  } = req.body;

  const validation = validateRequest({
    service_name,
    service_price,
    service_description,
    service_discount,
    service_category_id,
    service_image,
  });

  if (!validation.isValid || !service_id) {
    return res.status(400).json({
      success: false,
      message: !service_id
        ? "inavid service id "
        : `Please provide all required fields  ${validation.missingFields}`,
    });
  }

  try {
    const UpdatedService = await pool.query(
      "UPDATE services SET  service_name = $1, service_price = $2, service_description = $3, service_discount = $4, service_category_id = $5, service_image = $6 WHERE service_id = $7 RETURNING *",
      [
        service_name,
        service_price,
        service_description,
        service_discount,
        service_category_id,
        service_image,
        service_id,
      ],
    );
    res
      .status(200)
      .json({ success: true, message: "service updated successfully" });
  } catch (error) {
    console.log(error.message);
    res
      .status(500)
      .json({ success: false, message: "service cannot be added " });
  }
};

//deletingin a service
export const deleteService = async (req, res) => {
  const { service_id } = req.params;
  if (!service_id) {
    return res.status(400).json({ message: "invalid service id " });
  }
  try {
    const checkService = await pool.query(
      "SELECT * FROM job_services WHERE service_id = $1",
      [service_id],
    );
    if (checkService.rows.length !== 0) {
      return res.status(400).json({
        success: false,
        message: "service cannot be removed ",
      });
    }
    const removeService = await pool.query(
      "DELETE FROM services WHERE service_id = $1 RETURNING *",
      [service_id],
    );
    if (removeService.rows.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "service not found " });
    }
    res.status(200).json({
      success: true,
      message: "service deleted successfully",
    });
  } catch (error) {
    console.log(error.message);
    res
      .status(500)
      .json({ success: false, message: "service cannot be deleted " });
  }
};

//new service category

export const newServiceCategory = async (req, res) => {
  const { name, description } = req.body;
  const validation = validateRequest({
    name,
    description,
  });

  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      message: `Please provide all required fields  ${validation.missingFields}`,
    });
  }

  try {
    const response = await pool.query(
      "INSERT INTO service_categories (category_name , category_description) VALUES ($1,$2)",
      [name, description],
    );
    res.status(200).json({
      success: true,
      message: "new service category added ",
    });
  } catch (error) {
    console.log(error.message);
    res
      .status(500)
      .json({ success: false, message: "service category cant be created " });
  }
};
