import { BrowserRouter, Routes, Route } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import History   from "./pages/History";
import Progress  from "./pages/Progress";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/"         element={<Dashboard />} />
        <Route path="/history"  element={<History />}   />
        <Route path="/progress" element={<Progress />}  />
      </Routes>
    </BrowserRouter>
  );
}
