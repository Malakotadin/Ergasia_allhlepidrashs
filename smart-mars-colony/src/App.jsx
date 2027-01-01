import './App.css';
import { Routes, Route } from 'react-router-dom';

import Home from './pages/Home.jsx';
import About from './pages/About.jsx';
import SubsystemA from './pages/SubsystemA.jsx';
import SubsystemB from './pages/SubsystemB.jsx';
import SubsystemC from './pages/SubsystemC.jsx';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/about" element={<About />} />
      <Route path="/subsysA" element={<SubsystemA />} />
      <Route path="/subsysB" element={<SubsystemB />} />
      <Route path="/subsysC" element={<SubsystemC />} />
      <Route path="/contact" element={<h2>Contact Page</h2>} />
    </Routes>
  );
}

export default App;
