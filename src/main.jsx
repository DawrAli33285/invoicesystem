import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { BrowserRouter,Routes,Route } from 'react-router-dom'
import InvoicePage from './invoice.jsx'
import Register from './register.jsx'
import ResetPassword from './resetpassword.jsx'
createRoot(document.getElementById('root')).render(
  <StrictMode>
<BrowserRouter>
<Routes>
<Route path='/' element={<App />}/>
<Route path='/invoice' element={<InvoicePage/>}/>
<Route path='/register' element={<Register />} />
<Route path='/resetpassword' element={<ResetPassword />} />
</Routes>
</BrowserRouter>
  </StrictMode>,
)
