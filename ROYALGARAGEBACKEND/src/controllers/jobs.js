import { pool } from "../../Db.js";

// client
// posting jobs(client getting a job )
export const job = async (req, res) => {
  const { vehicle_id, appointment_day, service_id } = req.body;

  const validation = validateRequest({
    vehicle_id,
    appointment_day,
    service_id,
  });

  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      message: `Please provide all required fields  ${validation.missingFields}`,
    });
  }
  let job_id;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const checkJob = await client.query(
      "SELECT job_id FROM jobs WHERE vehicle_id = $1 AND job_current_status <> $2",
      [vehicle_id, "completed"],
    );

    if (checkJob.rows.length > 0) {
      job_id = checkJob.rows[0].job_id;
    } else {
      const newJob = await client.query(
        "INSERT INTO jobs(vehicle_id,appointment_day) VALUES ($1,$2) RETURNING job_id ",
        [vehicle_id, appointment_day],
      );
      job_id = newJob.rows[0].job_id;
    }
    //check if service is already been done to a vehicle
    const checkServiceStatus = await client.query(
      "SELECT  * FROM job_services WHERE job_id = $1 AND service_id = $2 ",
      [job_id, service_id],
    );
    if (checkServiceStatus.rows.length !== 0) {
      return res.status(400).json({
        success: false,
        message: "service already in progress",
      });
    }
    const servicesJobs = await client.query(
      "INSERT INTO job_services ( service_id ,job_id ) VALUES ($1,$2)",
      [service_id, job_id],
    );
    const garageSlot = await client.query(
      "SELECT * FROM vehicle_in_garage WHERE job_id = $1",
      [job_id],
    );
    if (garageSlot.rows.length == 0) {
      await client.query(
        "INSERT INTO vehicle_in_garage (job_id ) VALUES ($1) ",
        [job_id],
      );
    }

    await client.query("COMMIT");
    res
      .status(200)
      .json({ success: true, message: "job created successfully" });
  } catch (error) {
    await client.query("ROLLBACK");
    console.log(error.message);
    res
      .status(500)
      .json({ success: false, message: "service cannot be created" });
  } finally {
    client.release();
  }
};

// fetching list jobs  for client (client subscribed jobs ) (get-method)

export const getAllJobs = async (req, res) => {
  const { client_id } = req.userinfo;

  try {
    const job = await pool.query(
      " SELECT * FROM jobs JOIN vehicle ON jobs.vehicle_id = vehicle.vehicle_id   WHERE client_id=$1 ORDER BY appointment_day ASC",
      [client_id],
    );
    res.status(200).json({ success: true, data: job.rows });
  } catch (error) {
    console.log(error.message);
    res
      .status(500)
      .json({ success: false, message: "job list cannot be displayed" });
  }
};

// getting details for a specific job client

export const jobInfo = async (req, res) => {
  const { job_id } = req.params;
  if (!job_id) {
    return res
      .status(400)
      .json({ success: false, message: "job id misssing " });
  }

  try {
    const jobDetails = await pool.query(
      `SELECT * 
      FROM job_services 
      JOIN jobs ON job_services.job_id = jobs.job_id 
      JOIN services ON services.service_id=job_services.service_id 
      LEFT JOIN service_assignment ON service_assignment.job_services_id=job_services.job_services_id
        LEFT JOIN employee ON employee.employee_id = service_assignment.employee_id
       JOIN vehicle ON vehicle.vehicle_id=jobs.vehicle_id 
       WHERE job_services.job_id=$1 `,
      [job_id],
    );
    const results = jobDetails.rows.reduce((acc, item) => {
      if (!acc.job_id) {
        acc.job_id = item.job_id;
        acc.appointment_day = item.appointment_day;

        acc.vehicle = {
          vehicle_id: item.vehicle_id,
          model: item.vehicle_model,
          brand: item.vehicle_brand,
          color: item.vehicle_color,
          license_plate: item.license_plate,
        };

        acc.services = [];
      }

      acc.services.push({
        service_id: item.service_id,
        service_name: item.service_name,
        service_price: item.service_price,
        status: item.status,
        employee_id: item.employee_id,
        employee_name: item.first_name + item.last_name,
        employee_email: item.email,
        status: item.status,
      });

      return acc;
    }, {});

    res.status(200).json({ success: true, data: results });
  } catch (error) {
    console.log(error.message);
    res.status(500).json({
      success: false,
      message: "job info cannot be diplayer internal server error",
    });
  }
};

//bling fetching services to be billed

export const billing = async (req, res) => {
  const { client_id } = req.userinfo;
  let count = 0;
  let totalprice = 0;
  let services = "";
  let is_it_billed = false;
  if (!client_id) {
    console.log("access denied");
  }
  try {
    const billingItems = await pool.query(
      "SELECT service_name, service_price,license_plate ,job_id, is_it_billed FROM jobs JOIN services ON jobs.service_id = services.service_id  JOIN vehicle ON jobs.vehicle_id = vehicle.vehicle_id WHERE client_id = $1 AND is_it_billed =$2  ",
      [client_id, is_it_billed],
    );
    console.log(billingItems.rows);

    if (!billingItems.length) {
      return res.status(400).json({
        success: false,
        message: "NO billing items at the moment",
      });
    }
    for (const item in billingItems.rows) {
      totalprice += Number(billingItems.rows[item].service_price);
      services +=
        billingItems.rows[item].license_plate +
        " " +
        billingItems.rows[item].service_name;
    }

    const addBillingItems = await pool.query(
      "INSERT INTO billing_services (client_id,total_amount,jobs) VALUES($1,$2,$3) RETURNING *",
      [client_id, totalprice, services],
    );

    if (!addBillingItems.length) {
      return res.status(400).json({ success: false, message: "error ocured" });
    }

    is_it_billed = true;
    for (const item in billingItems.rows) {
      const updateBillingStatus = await pool.query(
        "UPDATE jobs SET is_it_billed =$1 ",
        [is_it_billed],
      );
    }

    res.status(200).json({
      success: true,
      message: "items added",
      data: addBillingItems.rows[0],
    });
  } catch (error) {
    console.log(error.message);
    res.status(500).json({ success: false, message: "server error" });
  }
};

///employees

///fetch job list for an employee assigned to him
export const employeeJobList = async (req, res) => {
  const { employee_id } = req.userinfo;

  try {
    const response = await pool.query(
      `SELECT * 
      FROM service_assignment 
      JOIN job_services ON service_assignment.job_services_id = job_services.job_services_id
      JOIN jobs ON jobs.job_id = job_services.job_id
      JOIN services ON services.service_id=job_services.service_id
      WHERE employee_id = $1
      `,
      [employee_id],
    );
    const results = response.rows.reduce((acc, item) => {
      let findService = acc.find(
        (service) => service.assignmentId === item.assignment_id,
      );

      if (!findService) {
        findService = {
          assignmentId: item.assignment_id,
          jobServiceId: item.job_services_id,
          service_name: item.service_name,
          service_image: item.service_image,
          assignedAt: item.assigned_at,
          appointment_day: item.appointment_day,
        };
        acc.push(findService);
      }
      return acc;
    }, []);
    res.status(200).json({
      success: true,
      data: results,
    });
  } catch (error) {
    console.log(error.message);
    res
      .status(500)
      .json({ success: false, message: " job list cannot be diplayed " });
  }
};

// list of all accepted ie in progress job for employee
export const InProgressEmployee = async (req, res) => {
  const { employee_id } = req.userinfo;

  try {
    const response = await pool.query(
      `SELECT * 
     FROM service_assignment 
     JOIN job_services ON service_assignment.job_services_id = job_services.job_services_id
     JOIN services ON services.service_id=job_service.service_id
     WHERE employee_id=$1 AND assignment_status =$2
     `,
      [employee_id, "accepted"],
    );
    res.status(200).json({
      success: true,
      data: response.rows,
    });
    console.log(response);
  } catch (error) {
    console.log(error.message);
    res
      .status(500)
      .json({ success: false, message: "list cannnot be displayed" });
  }
};

//employee accepting a job
export const acceptJob = async (req, res) => {
  const { employee_id } = req.userinfo;

  const { assignment_id } = req.body;
  const validation = validateRequest({
    assignment_id,
  });

  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      message: `Please provide all required fields  ${validation.missingFields}`,
    });
  }
  const date = Date().split("G", 1).toString();

  try {
    const checkId = await pool.query(
      "SELECT * FROM service_assignment WHERE assignment_id = $1 AND employee_id=$2 AND assignment_status =$3 ",
      [assignment_id, employee_id, "pending"],
    );

    if (checkId.rows.length == 0) {
      return res
        .status(400)
        .json({ success: false, message: "service cant be accepted" });
    }
    const updateJobService = await pool.query(
      `UPDATE service_assignment
   SET assignment_status = $1,
       accepted_at = CURRENT_TIMESTAMP
   WHERE assignment_id = $2
     AND employee_id = $3
   RETURNING *`,
      ["accepted", assignment_id, employee_id],
    );

    res.status(200).json({
      success: true,
      message: "job accepted",
      data: updateJobService.rows[0],
    });
  } catch (error) {
    console.log(error.message);
    res.status(500).json({ success: false, message: "job cant be accepted" });
  }
};

// job status updater
export const updateJobStatus = async (req, res) => {
  const { employee_id } = req.userinfo;

  const { trackStatus, job_services_id } = req.body;
  const validation = validateRequest({
    trackStatus,
    job_services_id,
  });

  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      message: `Please provide all required fields  ${validation.missingFields}`,
    });
  }
  try {
    const updateStatus = await pool.query(
      "INSERT INTO job_services_tracking (job_service_id,track_status) VALUES($1,$2)",
      [job_services_id, trackStatus],
    );
    res.status(200).json({
      success: true,
      message: "job updated successfully",
    });
  } catch (error) {
    console.log(error.message);
    res.status(500).json({ success: false, message: "server error" });
  }
};

///admin section

// fetching all jobs for admin view (get-method) non assigned jobs
//
export const AllJobs = async (req, res) => {
  try {
    const job = await pool.query(
      `SELECT first_name,last_name,phone_number,license_plate,vehicle_brand,vehicle_color,service_name,js.job_services_id ,j.job_id ,assignment_status ,vg.in_garage 
       FROM jobs j 
       JOIN job_services js ON js.job_id =j.job_id
       JOIN vehicle_in_garage vg ON vg.job_id= j.job_id
        JOIN vehicle v ON j.vehicle_id = v.vehicle_id
         JOIN client c  ON c.client_id= v.client_id 
         JOIN services s ON s.service_id = js.service_id 
                   LEFT JOIN service_assignment sa ON js.job_services_id = sa.job_services_id 
         WHERE employee_id IS NULL `,
    );

    const result = job.rows.reduce((acc, item) => {
      const existingJob = acc.find((job) => job.job_id === item.job_id);

      if (!existingJob) {
        const newJob = {
          job_id: item.job_id,
          // isInGarage: item.in_garage ? true : false,
          vehicle: {
            vehicle_id: item.vehicle_id,
            model: item.vehicle_model,
            brand: item.vehicle_brand,
            color: item.vehicle_color,
            plate: item.license_plate,
          },
          client: {
            name: item.first_name + " " + item.last_name,
            email: item.email,
            phone: item.phone_number,
          },

          services: [],
        };

        acc.push(newJob);
      }

      const job = acc.find((job) => job.job_id === item.job_id);

      job.services.push({
        job_services_id: item.job_services_id,
        service_name: item.service_name,
        status: item.assignment_status,
      });

      return acc;
    }, []);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.log(error.message);
    res
      .status(500)
      .json({ success: false, message: "jobs list cannot be diplayed" });
  }
};

//fetching in progress jobs

export const inProgress = async (req, res) => {
  try {
    const response = await pool.query(
      `SELECT
    employee.first_name AS employee_first_name,
    employee.last_name AS employee_last_name,
    employee.email AS employee_email,
    client.first_name AS client_first_name,
    client.last_name AS client_last_name,
    client.phonenumber,
    client.email AS client_email,
    vehicle.license_plate,
    vehicle.vehicle_brand,
    vehicle.vehicle_color,
    services.service_name,
    jobs.job_id,
    service_assignment.*
FROM jobs
JOIN job_services
    ON job_services.job_id = jobs.job_id
JOIN vehicle
    ON jobs.vehicle_id = vehicle.vehicle_id
JOIN client
    ON client.client_id = vehicle.client_id
JOIN services
    ON services.service_id = job_services.service_id
LEFT JOIN service_assignment
    ON job_services.job_services_id = service_assignment.job_services_id
JOIN employee
    ON employee.employee_id = service_assignment.employee_id
WHERE service_assignment.employee_id IS NOT NULL;`,
    );
    const result = response.rows.reduce((acc, item) => {
      const existingJob = acc.find((job) => job.job_id === item.job_id);

      if (!existingJob) {
        const newJob = {
          job_id: item.job_id,

          vehicle: {
            vehicle_id: item.vehicle_id,
            model: item.vehicle_model,
            brand: item.vehicle_brand,
            color: item.vehicle_color,
            plate: item.license_plate,
          },
          client: {
            name: item.client_first_name + " " + item.client_last_name,
            email: item.client_email,
            phone: item.phonenumber,
          },

          services: [],
        };

        acc.push(newJob);
      }

      const job = acc.find((job) => job.job_id === item.job_id);

      job.services.push({
        job_services_id: item.job_services_id,
        service_name: item.service_name,
        status: item.assignment_status,
        assignedTo: {
          first_name: item.employee_first_name,
          last_name: item.employee_last_name,
        },
        assignedAt: item.assigned_at,
        hasBeenAccepted: item.assignment_status,
      });

      return acc;
    }, []);
    res.status(200).json({ success: true, data: result, raw: response.rows });
  } catch (error) {
    console.log(error.message);
    res
      .status(500)
      .json({ success: false, message: "list cannot be displayed" });
  }
};

///assign jobs to workers (post method)

export const assignJob = async (req, res) => {
  const { employee_id, job_services_id } = req.body;
  const validation = validateRequest({
    employee_id,
    job_services_id,
  });

  if (!validation.isValid) {
    return res.status(400).json({
      success: false,
      message: `Please provide all required fields  ${validation.missingFields}`,
    });
  }

  try {
    const checkAssigned = await pool.query(
      "SELECT * FROM service_assignment WHERE  job_services_id= $1",
      [job_services_id],
    );

    if (checkAssigned.rows.length > 0) {
      return res
        .status(400)
        .json({ success: false, message: "service already assigned" });
    }

    const assignJob = await pool.query(
      "INSERT INTO service_assignment (job_services_id, employee_id)  VALUES ($1,$2) RETURNING * ",
      [job_services_id, employee_id],
    );

    let findEmployee = await pool.query(
      "SELECT employee_id, first_name,last_name FROM employee WHERE employee_id =$1",
      [assignJob.rows[0].employee_id],
    );
    res.status(200).json({
      success: true,
      message: `job assigned to ${findEmployee.rows[0].first_name + findEmployee.rows[0].last_name}`,
    });
  } catch (error) {
    console.log(error.message);
    res
      .status(500)
      .json({ success: false, message: "servicec cannot be assigned " });
  }
};

///details for a specific job

export const jobDetails = async (req, res) => {
  const { job_id } = req.params;
  if (!job_id) {
    return res.status(400).json({ success: false, message: "invalid job_id" });
  }
  try {
    const response = await pool.query(
      `SELECT
       c.first_name AS client_first_name,
      c.second_name AS client_second_name,
      c.last_name AS client_last_name,
      e.first_name AS employee_first_name,
      e.last_name AS employee_last_name,
      sa.employee_id AS employee_id,
      js.job_services_id,
      v.vehicle_id,
      vehicle_color,vehicle_model,vehicle_brand,job_creation_time,service_name, service_image,license_plate,assigned_at, sc.category_name
      FROM job_services js
      JOIN jobs j  ON j.job_id=js.job_id 
      JOIN vehicle v  ON v.vehicle_id=j.vehicle_id
       JOIN client c  ON c.client_id=v.client_id
        JOIN services s  ON js.service_id=s.service_id 
        JOIN service_categories sc  ON sc.service_category_id = s.service_category_id 
         LEFT JOIN service_assignment sa ON sa.job_services_id=js.job_services_id
          LEFT JOIN employee e  ON e.employee_id = sa.employee_id WHERE js.job_id=$1`,
      [job_id],
    );
    const result = response.rows.reduce((acc, item) => {
      if (!acc.job_services_id) {
        acc.job_services_id = item.job_services_id;
        acc.client = {
          name: item.client_first_name + item.client_last_name,
          email: item.email,
          phone: item.phonenumber,
        };
        acc.vehicle = {
          vehicle_id: item.vehicle_id,
          model: item.vehicle_model,
          brand: item.vehicle_brand,
          color: item.vehicle_color,
          plate: item.license_plate,
        };
        acc.serviceInfo = [];
      }
      acc.serviceInfo.push({
        job_services_id: item.job_services_id,
        requestedAt: item.job_creation_time,
        service_name: item.service_name,
        service_image: item.service_image,
        assignedTo: item.employee_id
          ? {
              employee_id: item.employee_id,
              first_name: item.employee_first_name,
              last_name: item.employee_last_name,
            }
          : null,
        assignedAt: item.employee_id ? item.assigned_at : null,
        service_category: item.category_name,
      });

      return acc;
    }, {});
    res.status(200).json({ success: true, data: result, raw: response.rows });
  } catch (error) {
    console.log(error.message);
    res
      .status(500)
      .json({ success: false, message: "job info  not available" });
  }
};
