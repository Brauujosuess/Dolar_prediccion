import Dolar from './components/Dolar.jsx'
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Hola from './components/Hola.jsx';
function App() {
  return (
    <Router>
      <Routes>
        <Route path="/dolar" element={<Dolar />} />
        <Route path="/hola" element={<Hola />} />
      </Routes>

    </Router>
  )
}

export default App
