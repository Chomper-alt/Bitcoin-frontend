// src/App.jsx
import { Routes, Route, Navigate } from "react-router-dom";
import { useUser } from "./contexts/UserContext";
import { COPY_TRADING_ENABLED } from "./config/features";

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
import PracticeTrade from "./dashboard/trade/PracticeTrade";
import AnalyticsPage from "./dashboard/trade/AnalyticsPage";
import ReplayPage from "./dashboard/trade/ReplayPage";
import Shop from "./shop/Shop";
import AdminEvents from "./admin/AdminEvents";
import { ClassDetailPage, EventDetailPage, EventsPage, TheaterPage } from "./events/Events";
import Purchases from "./dashboard/Purchases";
import VIP from "./dashboard/VipDashboard";
import Referrals from "./dashboard/Referrals";
import Settings from "./dashboard/Settings";
import FamilyPage, { JoinFamily } from "./family/Family";
import { afterAuthPath } from "./utils/afterLogin";

import VerifyPhone from "./pages/VerifyPhone";

import Admin from "./pages/Admin";
import AdminDashboard from "./admin/AdminDashboard";
import ManageUsers from "./admin/ManageUsers";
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
          element={!user ? <Login /> : <Navigate to={afterAuthPath(user)} replace />}
        />
        <Route
          path="/register"
          element={!user ? <Register /> : <Navigate to={afterAuthPath(user)} replace />}
        />
        <Route path="/logout" element={<Logout />} />
        {/* Family invite links work before logging in: the invite is shown after login or sign-up. */}
        <Route element={<MainLayout />}>
          <Route path="/family/join/:token" element={<JoinFamily />} />
        </Route>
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
          <Route path="shop" element={<Shop />} />
          <Route path="shop/:section" element={<Shop />} />
          {/* Old links: the catalogue is the shop again, and collectibles were removed */}
          <Route path="catalogue" element={<Navigate to="/dashboard/shop" replace />} />
          <Route path="catalogue/*" element={<Navigate to="/dashboard/shop" replace />} />
          <Route path="collection" element={<Navigate to="/dashboard/shop" replace />} />
          <Route path="events" element={<EventsPage />} />
          <Route path="events/:slug" element={<EventDetailPage />} />
          <Route path="theater" element={<TheaterPage />} />
          <Route path="theater/:slug" element={<ClassDetailPage />} />
          <Route path="purchases" element={<Purchases />} />
          <Route path="referrals" element={<Referrals />} />
          <Route path="family" element={<FamilyPage />} />
          <Route path="settings" element={<Settings />} />
          {/* Trading is practice only: a free practice balance at real prices */}
          <Route path="trade" element={<PracticeTrade />} />
          <Route path="trade/analytics" element={<AnalyticsPage />} />
          <Route path="trade/replay" element={<ReplayPage />} />
          {/* Old links: the wallet became the shop; live trading, copy trading and signals are gone */}
          <Route path="wallet" element={<Navigate to="/dashboard/shop" replace />} />
          <Route path="transactions" element={<Navigate to="/dashboard/purchases" replace />} />
          {["trade/demo", "trade/live", "trade/copy"].map((p) => (
            <Route key={p} path={p} element={<Navigate to="/dashboard/trade" replace />} />
          ))}
          <Route path="request-signal" element={<Navigate to="/dashboard/trade" replace />} />
        </Route>

        {/* Old wallet links go to the shop */}
        <Route path="/wallet/*" element={<Navigate to="/dashboard/shop" replace />} />
        <Route path="/wallet-history" element={<Navigate to="/dashboard/purchases" replace />} />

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
          <Route path="tickets" element={<ManageTickets />} />
          <Route path="mentors" element={<AdminMentorQueue />} />
          <Route path="mentors/:id" element={<AdminMentorApplication />} />
          <Route path="mentorship-students" element={<AdminEnrolments />} />
          <Route path="hpdm" element={<AdminHpdm />} />
          <Route path="hpdm/:id" element={<AdminHpdmProgram />} />
          <Route path="events" element={<AdminEvents />} />
          <Route path="events/:id" element={<AdminEvents />} />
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