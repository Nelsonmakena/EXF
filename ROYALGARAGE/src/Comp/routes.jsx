import { Route, Routes, Navigate } from "react-router-dom";
import { lazy, Suspense } from "react";

// Normal imports — small/common pages
import Userlogin from "../pages/clients/Userlogin";
import Pages404 from "./Pages404";
import WkLogin from "../pages/employee-module/WkLogin";
import NotAuth from "./notauth";
// import NullComponent from "./../pages/null";

import InventoryView from "@/pages/ADMIN/pages/catalog/inventoryView";
import SystemLogin from "./../pages/system/system-login";
import AdminLogin from "@/pages/ADMIN/pages/Adminlogin";
import { Spinner } from "@/components/ui/spinner";

//team-leader-routes
const TeamLeaderIndex = lazy(
  () => import("@/pages/employee-module/teamleader/index"),
);
const TeamHome = lazy(
  () => import("@/pages/employee-module/teamleader/pages/home"),
);

//assessments module routes
const AssessmentIndex = lazy(
  () => import("@/pages/employee-module/Assessments/index"),
);
const AssessmentHome = lazy(
  () => import("@/pages/employee-module/Assessments/pages/home"),
);
const AssessmentVehicles = lazy(
  () => import("@/pages/employee-module/Assessments/pages/vehicles"),
);
const AssessmentClient = lazy(
  () => import("@/pages/employee-module/Assessments/pages/client"),
);
const AssessmentSingleVehicle = lazy(
  () => import("@/pages/employee-module/Assessments/pages/single_vehicle"),
);

///system
const SystemIndex = lazy(() => import("@/pages/system/index"));
const EmployeeRoles = lazy(
  () => import("@/pages/system/accountsMangament/employee-role"),
);
const EmployeePositions = lazy(
  () => import("@/pages/system/accountsMangament/employee-postions"),
);
const AccountsRoles = lazy(
  () => import("@/pages/system/accountsMangament/accounts-role"),
);
const Accounts = lazy(
  () => import("@/pages/system/accountsMangament/accounts"),
);
const Account = lazy(
  () => import("@/pages/system/accountsMangament/singleaccountpage"),
);
const SystemDashboard = lazy(() => import("@/pages/system/dashboard"));
const SystemServiceCategories = lazy(
  () => import("@/pages/system/serviceManagment/serviceCategories"),
);

// Common
const Template = lazy(() => import("../pages/Common"));
const Home = lazy(() => import("../pages/Common/Home"));
const About = lazy(() => import("../pages/Common/About"));
const Service = lazy(() => import("../pages/Common/Services"));
const Products = lazy(() => import("../pages/Common/products"));

// Client
const HomeClient = lazy(() => import("../pages/clients/HomeClient"));
const Vehicles = lazy(() => import("../pages/clients/Vehicles"));
const Appointment = lazy(() => import("../pages/clients/appointments"));
const Feedback = lazy(() => import("../pages/clients/Feedback"));
const ClientServices = lazy(() => import("../pages/clients/ClientServices"));
const ProfileEdit = lazy(() => import("../pages/clients/ProfileEdit"));
const Cart = lazy(() => import("./cart"));
const Shop = lazy(() => import("../pages/clients/shop"));
const ClientJob = lazy(() => import("@/pages/clients/clientJob"));

// Admin
const AdminHome = lazy(() => import("../pages/ADMIN/pages/adminhome"));
const AdminViewProducts = lazy(
  () => import("@/pages/ADMIN/pages/Adminproducts"),
);
const AdminViewServices = lazy(
  () => import("@/pages/ADMIN/pages/Adminservices"),
);
const ServiceCategories = lazy(
  () => import("@/pages/ADMIN/pages/catalog/servicecategory"),
);
const WorkerView = lazy(
  () => import("@/pages/ADMIN/pages/managment/workerview"),
);
const JobList = lazy(() => import("../pages/ADMIN/pages/joblist"));
const RolesView = lazy(() => import("@/pages/ADMIN/pages/managment/roles"));
const AdminJobCard = lazy(() => import("@/pages/ADMIN/pages/adminJobCard"));
const InprogressJobs = lazy(() => import("../pages/ADMIN/pages/inProgresJobs"));
const Messages = lazy(() => import("../pages/ADMIN/pages/messages"));
const SingleMessage = lazy(() => import("../pages/ADMIN/pages/singlemessage"));
const ClientsView = lazy(
  () => import("../pages/ADMIN/pages/managment/clientsview"),
);
const ClientInfoView = lazy(
  () => import("@/pages/ADMIN/pages/managment/clientinfoView"),
);

// Worker
const WorkerTemplate = lazy(
  () => import("@/pages/employee-module/normal-employee/index"),
);

const EmployeeProfileEdit = lazy(
  () => import("../pages/employee-module/employeeProfileEdit"),
);
const WkJobs = lazy(
  () => import("@/pages/employee-module/normal-employee/pages/jobs"),
);
const WkMessages = lazy(
  () => import("@/pages/employee-module/normal-employee/pages/messages"),
);
const WkJobCard = lazy(
  () => import("@/pages/employee-module/normal-employee/pages/jobcard"),
);
const WkSchedule = lazy(
  () => import("@/pages/employee-module/normal-employee/pages/schedule"),
);
const WorkerDashboard = lazy(
  () => import("@/pages/employee-module/normal-employee/pages/dashbaord"),
);

// Authentication
const Authenticated = lazy(() => import("./authenication/auth"));

const ClientIndex = lazy(() => import("../pages/clients/clientIndex"));

const AdminIndex = lazy(() => import("../pages/ADMIN/pages/adminIndex"));

export default function AppRoutes() {
  return (
    <Suspense
      fallback={
        <div className="w-full h-screen flex items-center justify-center">
          <Spinner></Spinner>
        </div>
      }
    >
      <Routes>
        {/* Common routes */}
        <Route path="/" element={<Template />}>
          <Route index element={<Navigate to="home" replace />} />
          <Route path="home" element={<Home />} />
          <Route path="about" element={<About />} />
          <Route path="services" element={<Service />} />
          <Route path="products" element={<Products />} />
        </Route>

        {/* Authentication / misc */}
        {/* <Route path="/null" element={<NullComponent />} /> */}
        <Route path="/login" element={<Userlogin />} />
        <Route path="/admin-login" element={<AdminLogin />} />
        <Route path="/wk" element={<WkLogin />} />
        <Route path="/not-authorized" element={<NotAuth />} />
        <Route path="/sys" element={<SystemLogin />} />

        {/* Client routes */}
        <Route
          path="/client"
          element={
            <Authenticated>
              <ClientIndex />
            </Authenticated>
          }
        >
          <Route path="dashboard" element={<HomeClient />} />
          <Route path="vehicles" element={<Vehicles />} />
          <Route path="appointment" element={<Appointment />} />
          <Route path="feedback" element={<Feedback />} />
          <Route path="services" element={<ClientServices />} />
          <Route path="profile" element={<ProfileEdit />} />
          <Route path="cart" element={<Cart />} />
          <Route path="shop" element={<Shop />} />
          <Route path=":job_id" element={<ClientJob />} />
        </Route>

        {/* Admin routes */}
        <Route
          path="/admin"
          element={
            <Authenticated>
              <AdminIndex />
            </Authenticated>
          }
        >
          <Route path="home" element={<AdminHome />} />

          <Route path="management">
            <Route index element={<Navigate to="workers" replace />} />
            <Route path="workers" element={<WorkerView />} />
            <Route path="clients" element={<ClientsView />} />
            <Route path="clients/:client_id" element={<ClientInfoView />} />
            <Route path="roles" element={<RolesView />} />
          </Route>

          <Route path="inventory">
            <Route index element={<Navigate to="products" replace />} />
            <Route path="products" element={<AdminViewProducts />} />
            <Route path="service-categories" element={<ServiceCategories />} />
            <Route path="services" element={<AdminViewServices />} />
            <Route path="stock" element={<InventoryView />} />
          </Route>

          <Route path="messages" element={<Messages />}>
            <Route path="messages/:id" element={<SingleMessage />} />
          </Route>

          <Route path="tasks">
            <Route index element={<Navigate to="jobs" replace />} />
            <Route path="jobs" element={<JobList />} />
            <Route path="in-progress" element={<InprogressJobs />} />
            <Route path="jobs/:job_id" element={<AdminJobCard />} />
          </Route>
        </Route>

        {/* system routes  */}
        <Route
          path="/misc"
          element={
            <Authenticated>
              <SystemIndex />
            </Authenticated>
          }
        >
          <Route path="dashboard" element={<SystemDashboard />} />
          <Route path="management">
            <Route path="employee-roles" element={<EmployeeRoles />} />
            <Route path="employee-positions" element={<EmployeePositions />} />
            <Route path="accounts" element={<Accounts />} />
            <Route path="accounts/:account_id" element={<Account />} />
            <Route path="accounts-roles" element={<AccountsRoles />} />
            <Route
              path="service-categories"
              element={<SystemServiceCategories />}
            />
          </Route>
        </Route>

        {/* Worker routes */}
        <Route
          path="/w001"
          element={
            <Authenticated>
              <WorkerTemplate />
            </Authenticated>
          }
        >
          <Route path="dashboard" element={<WorkerDashboard />} />
          <Route path="schedule" element={<WkSchedule />} />

          <Route path="jobs" element={<WkJobs />} />
          <Route path="jobs/:jobId" element={<WkJobCard />} />
          <Route path="messages" element={<WkMessages />} />
          <Route path="profile-edit" element={<EmployeeProfileEdit />} />
        </Route>

        {/* teamleaderroutes */}
        <Route path="/unit" element={<TeamLeaderIndex />}>
          <Route path="home" element={<TeamHome />} />
          <Route path="profile-edit" element={<EmployeeProfileEdit />} />
        </Route>

        {/* assessments routes */}

        <Route
          path="/assessment"
          element={
            <Authenticated>
              <AssessmentIndex />
            </Authenticated>
          }
        >
          <Route path="home" />
          <Route path="vehicle" element={<AssessmentVehicles />} />
          <Route path="client" element={<AssessmentClient />} />
          <Route
            path="vehicle/:garage_id"
            element={<AssessmentSingleVehicle />}
          />
          <Route path="profile-edit" element={<EmployeeProfileEdit />} />
        </Route>
        {/* 404 */}

        <Route path="*" element={<Pages404 />} />
      </Routes>
    </Suspense>
  );
}
