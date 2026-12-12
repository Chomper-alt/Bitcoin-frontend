// src/App.jsx
import { Routes, Route, Navigate } from "react-router-dom";
import { useUser } from "./contexts/UserContext";
import { COPY_TRADING_ENABLED, DEPOSITS_ENABLED, WITHDRAWALS_ENABLED } from "./config/features";

import Landing from "./pages/Landing";
import Home from "./pages/Home";
import AboutUs from "./pages/AboutUs";
import Support from "./pages/Support";
import Review from "./pages/Review";
import Legal from "./pages/Legal";

import Login from "./pages/Login";
import Logout from "./pages/Logout";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./auth/ResetPassword";

import DashboardLayout from "./pages/DashboardLayout";
import Overview from "./dashboard/Overview";
import { LearnBook, LearnChapter, LearnLibrary } from "./learn/Learn";
import AcademyPlans from "./learn/AcademyPlans";
import { MentorApply, MentorshipHome } from "./mentorship/Mentorship";
import { AdminEnrolments, AdminMentorApplication, AdminMentorQueue } from "./mentorship/AdminMentors";
import { StudentPanel } from "./mentorship/Student";
import { AdminHpdm, AdminHpdmProgram, HpdmStudent, HpdmTeachingProgram } from "./mentorship/Hpdm";
import { TeachingPanel, TeachingStudent } from "./mentorship/Teaching";
import MentorshipPanel, { ToPanel } from "./mentorship/panel/MentorshipPanel";
import PanelHome from "./mentorship/panel/PanelHome";
import MentorshipChat from "./mentorship/chat/Chat";
import { AdminChatFlags, AdminChatView } from "./mentorship/chat/AdminChat";
import Profile from "./dashboard/UserProfile";
import VIP from "./dashboard/VipDashboard";
import Wallet from "./dashboard/Wallet";
import Transactions from "./dashboard/Transactions";
import Referrals from "./dashboard/Referrals";
import Settings from "./dashboard/Settings";
import Trade from "./dashboard/Trade";
import LiveTrade from "./dashboard/trade/LiveTrade";
import CopyTrade from "./dashboard/trade/CopyTrade";
import RequestSignalCode from "./pages/RequestSignalCode";

import WalletHistory from "./pages/WalletHistory";
import Deposit from "./dashboard/Deposit";
import Withdraw from "./dashboard/Withdraw";
import VerifyPhone from "./pages/VerifyPhone";

import Admin from "./pages/Admin";
import AdminDashboard from "./admin/AdminDashboard";
import ManageUsers from "./admin/ManageUsers";
import ManageTransactions from "./admin/ManageTransactions";
import ManageTickets from "./admin/ManageTickets";
import AdminSignals from "./admin/AdminSignals";
import AdminSignalRequests from "./admin/AdminSignalRequest";

import AppLoader from "./components/AppLoader";
import MobileAppBridge from "./mobile/MobileAppBridge";
import MainLayout from "./components/MainLayout";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

function App() {
  const { user, loading } = useUser();

  if (loading) return <AppLoader />;

  const RequireUser = ({ children }) =>
    user ? children : <Navigate to="/login" replace />;

  const RequireAdmin = ({ children }) =>
    user?.isAdmin ? children : <Navigate to="/dashboard/overview" replace />;

  return (
    <>
      <MobileAppBridge />
      <Routes>
        {/* First page: name, Register and Log in only. The full home page is at /home. */}
        <Route path="/" element={<Landing />} />

        <Route element={<MainLayout />}>
          {/* Home is for signed-in users only; others are sent to log in. */}
          <Route
            path="/home"
            element={
              <RequireUser>
                <Home />
              </RequireUser>
            }
          />
          <Route path="/about" element={<AboutUs />} />
          <Route path="/support" element={<Support />} />
          <Route path="/review" element={<Review />} />
          <Route path="/terms" element={<Legal doc="terms" />} />
          <Route path="/privacy" element={<Legal doc="privacy" />} />
          <Route path="/cookies" element={<Legal doc="cookies" />} />
          <Route path="/risk" element={<Legal doc="risk" />} />
        </Route>

        {/* AUTH ROUTES */}
        <Route
          path="/login"
          element={!user ? <Login /> : <Navigate to="/home" replace />}
        />
        <Route
          path="/register"
          element={!user ? <Register /> : <Navigate to="/home" replace />}
        />
        <Route path="/logout" element={<Logout />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />

        {/* USER DASHBOARD */}
        <Route
          path="/dashboard/*"
          element={
            <RequireUser>
              <DashboardLayout />
            </RequireUser>
          }
        >
          <Route index element={<Navigate to="overview" replace />} />
          <Route path="overview" element={<Overview />} />
          <Route path="learn" element={<LearnLibrary />} />
          <Route path="learn/plans" element={<AcademyPlans />} />
          <Route path="learn/:bookId" element={<LearnBook />} />
          <Route path="learn/:bookId/:chapterSlug" element={<LearnChapter />} />
          <Route path="mentorship" element={<MentorshipHome />} />
          <Route path="mentorship/apply" element={<MentorApply />} />
          <Route path="mentorship/student" element={<StudentPanel />} />
          <Route path="mentorship/hpdm" element={<HpdmStudent />} />
          {/* Teaching moved to the mentorship panel */}
          <Route path="mentorship/teaching/*" element={<ToPanel />} />
          <Route path="profile" element={<Profile />} />
          <Route path="vip" element={<VIP />} />
          <Route path="wallet" element={<Wallet />} />
          <Route path="transactions" element={<Transactions />} />
          <Route path="referrals" element={<Referrals />} />
          <Route path="settings" element={<Settings />} />
          <Route path="trade" element={<Trade />} />
          <Route path="trade/demo" element={<LiveTrade mode="practice" />} />
          <Route path="trade/live" element={<LiveTrade />} />
          {/* Copy trading is switched off in src/config/features.js; old links go to the trade menu */}
          <Route
            path="trade/copy"
            element={COPY_TRADING_ENABLED ? <CopyTrade /> : <Navigate to="/dashboard/trade" replace />}
          />
          <Route
            path="request-signal"
            element={COPY_TRADING_ENABLED ? <RequestSignalCode /> : <Navigate to="/dashboard/trade" replace />}
          />
        </Route>

        {/* DIRECT WALLET ROUTES */}
        <Route
          path="/wallet"
          element={
            <RequireUser>
              <Wallet />
            </RequireUser>
          }
        />
        <Route
          path="/wallet/deposit"
          element={
            DEPOSITS_ENABLED ? (
              <RequireUser>
                <Deposit />
              </RequireUser>
            ) : (
              <Navigate to="/wallet" replace />
            )
          }
        />
        <Route
          path="/wallet/withdraw"
          element={
            WITHDRAWALS_ENABLED ? (
              <RequireUser>
                <Withdraw />
              </RequireUser>
            ) : (
              <Navigate to="/wallet" replace />
            )
          }
        />
        <Route
          path="/wallet-history"
          element={
            <RequireUser>
              <WalletHistory />
            </RequireUser>
          }
        />

        {/* MENTORSHIP PANEL: mentors and students (members in a general mentorship or HPDM) */}
        <Route
          path="/mentorship"
          element={
            <RequireUser>
              <MentorshipPanel />
            </RequireUser>
          }
        >
          <Route index element={<PanelHome />} />
          <Route path="messages" element={<MentorshipChat />} />
          <Route path="messages/:id" element={<MentorshipChat />} />
          <Route path="general" element={<StudentPanel />} />
          <Route path="hpdm" element={<HpdmStudent />} />
          <Route path="teaching" element={<TeachingPanel />} />
          <Route path="teaching/:id" element={<TeachingStudent />} />
          <Route path="teaching/hpdm/:id" element={<HpdmTeachingProgram />} />
          <Route path="profile" element={<MentorshipHome />} />
          <Route path="*" element={<Navigate to="/mentorship" replace />} />
        </Route>

        {/* VERIFICATION */}
        <Route path="/verify-phone/:token" element={<VerifyPhone />} />

        {/* ADMIN ROUTES */}
        <Route
          path="/admin/*"
          element={
            <RequireAdmin>
              <Admin />
            </RequireAdmin>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="users" element={<ManageUsers />} />
          <Route path="mod" element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="transactions" element={<ManageTransactions />} />
          <Route path="tickets" element={<ManageTickets />} />
          <Route path="mentors" element={<AdminMentorQueue />} />
          <Route path="mentors/:id" element={<AdminMentorApplication />} />
          <Route path="mentorship-students" element={<AdminEnrolments />} />
          <Route path="hpdm" element={<AdminHpdm />} />
          <Route path="hpdm/:id" element={<AdminHpdmProgram />} />
          <Route path="chat" element={<AdminChatFlags />} />
          <Route path="chat/:id" element={<AdminChatView />} />
          <Route
            path="signals"
            element={COPY_TRADING_ENABLED ? <AdminSignals /> : <Navigate to="/admin/dashboard" replace />}
          />
          <Route
            path="signal-requests"
            element={COPY_TRADING_ENABLED ? <AdminSignalRequests /> : <Navigate to="/admin/dashboard" replace />}
          />
        </Route>
      </Routes>

      <ToastContainer position="top-right" autoClose={3000} />
    </>
  );
}

export default App;