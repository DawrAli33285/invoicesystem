import React, { useState, useEffect } from 'react';
import { CreditCard, Download, ExternalLink, ArrowUpRight, ArrowDownRight, Clock, RefreshCw } from 'lucide-react';
import { BASE_URL } from './baseurl';
import { stripePromise } from './StripeConfig';
import PaymentModal from './PaymentModal';
import { Elements } from '@stripe/react-stripe-js';

const InvoicePage = () => {
  const [activeTab, setActiveTab] = useState('invoices');
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
const [paymentInvoice, setPaymentInvoice] = useState(null);
  // Get token from localStorage or your auth system
  const getAuthToken = () => {
    return localStorage.getItem('token'); // Adjust based on your auth implementation
  };

  useEffect(() => {
    fetchInvoices();
  }, []);

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const token = getAuthToken();
      if (!token) {
        setError('Please login to view invoices');
        setLoading(false);
        return;
      }

      const response = await fetch(`${BASE_URL}/getUserInvoices`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch invoices');
      }

      const data = await response.json();
      setInvoices(data.invoices || []);
    } catch (e) {
      console.error('Error fetching invoices:', e.message);
      setError('Failed to load invoices. Please try again.');
    } finally {
      setLoading(false);
    }
  };


  const handlePayNow = (invoice) => {
    setPaymentInvoice(invoice);
    setShowPaymentModal(true);
  };


  const downloadReceipt = (invoice) => {
    const divider = '='.repeat(50);
    const spacer = '-'.repeat(50);
    
    // Create professional CSV receipt with better formatting
    const csvContent = [
      [divider],
      ['PAYMENT RECEIPT'],
      [divider],
      [''],
      ['RECEIPT INFORMATION'],
      [spacer],
      ['Invoice Number:', `#${invoice._id.slice(-8).toUpperCase()}`],
      ['Invoice ID:', invoice._id],
      ['Status:', invoice.status],
      ['Issue Date:', formatDate(invoice.createdAt)],
      ['Payment Date:', invoice.paidDate ? formatDate(invoice.paidDate) : 'Pending'],
      [''],
      ['CUSTOMER INFORMATION'],
      [spacer],
      ['Email Address:', invoice.user?.email || 'N/A'],
      ['Customer ID:', invoice.user?._id || 'N/A'],
      [''],
      ['PAYMENT DETAILS'],
      [spacer],
      ['Item Description:', invoice.description || 'Payment Invoice'],
      ['Amount:', formatCurrency(invoice.price)],
      ['Currency:', 'USD'],
      ['Payment Method:', 'Credit Card (Stripe)'],
      [''],
      ['AMOUNT BREAKDOWN'],
      [spacer],
      ['Subtotal:', formatCurrency(invoice.price)],
      ['Tax (0%):', '$0.00'],
      ['Discount:', '$0.00'],
      [''],
      ['TOTAL AMOUNT PAID:', formatCurrency(invoice.price)],
      [''],
      [divider],
      [''],
      ['Thank you for your payment!'],
      [''],
      ['For questions or support, please contact us at:'],
      ['Email: orders@enrichifydata.com'],
      [''],
      ['This is an automated receipt. Please keep it for your records.'],
      [divider],
      [''],
      ['Generated on:', new Date().toLocaleString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      })]
    ].map(row => row.join(',')).join('\n');
  
    // Create blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    const filename = `Receipt_${invoice._id.slice(-8).toUpperCase()}_${new Date().toISOString().split('T')[0]}.csv`;
    
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Show success message
    alert('Receipt downloaded successfully!');
  };



  // Calculate total paid credits
  const calculateTotalCredits = () => {
    return invoices
      .filter(inv => inv.status === 'Paid')
      .reduce((total, inv) => total + (inv.price || 0), 0);
  };

  // Generate transaction history from invoices
  const generateTransactionHistory = () => {
    return invoices
      .filter(inv => inv.status === 'Paid')
      .map(inv => ({
        id: inv._id,
        type: 'credit',
        amount: inv.price,
        description: `Invoice Payment - ${inv.description || 'Credit Purchase'}`,
        date: inv.paidDate || inv.createdAt
      }))
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  };

  const getStatusColor = (status) => {
    return status === 'Paid' 
      ? 'bg-green-100 text-green-800 border-green-200' 
      : 'bg-amber-100 text-amber-800 border-amber-200';
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount || 0);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const transactions = generateTransactionHistory();
  const creditBalance = calculateTotalCredits();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Billing & Invoices</h1>
              <p className="mt-1 text-sm text-gray-500">Manage your invoices and payments</p>
            </div>
            <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg px-6 py-4 shadow-lg">
              <p className="text-sm text-blue-100 font-medium">Total Paid Amount</p>
              <p className="text-3xl font-bold text-white mt-1">{formatCurrency(creditBalance)}</p>
              <p className="text-xs text-blue-100 mt-1">from all invoices</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8">
            <button
              onClick={() => setActiveTab('invoices')}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'invoices'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Invoices
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === 'history'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Payment History
            </button>
          </nav>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="bg-white rounded-xl shadow-md p-12 text-center mt-6">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <p className="mt-4 text-gray-600">Loading invoices...</p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mt-6">
            <p className="text-red-600">{error}</p>
            <button 
              onClick={fetchInvoices}
              className="mt-2 flex items-center gap-2 text-red-700 hover:text-red-800 font-medium"
            >
              <RefreshCw className="w-4 h-4" />
              Try again
            </button>
          </div>
        )}

        {/* Content */}
        {!loading && !error && (
          <div className="mt-6 mb-12">
            {activeTab === 'invoices' && (
              <div className="space-y-6">
                {invoices.length === 0 ? (
                  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
                    <p className="text-gray-500">No invoices found</p>
                  </div>
                ) : (
                  <div className="grid gap-4">
                    {invoices.map((invoice) => (
                      <div
                        key={invoice._id}
                        className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3">
                              <h3 className="text-lg font-semibold text-gray-900">
                                Invoice #{invoice._id.slice(-8).toUpperCase()}
                              </h3>
                              <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(invoice.status)}`}>
                                {invoice.status}
                              </span>
                            </div>
                            <p className="text-sm text-gray-600 mt-1">
                              {invoice.description || 'Payment Invoice'}
                            </p>
                            
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4">
                              <div>
                                <p className="text-xs text-gray-500 font-medium">Created Date</p>
                                <p className="text-sm text-gray-900 mt-1">{formatDate(invoice.createdAt)}</p>
                              </div>
                              {invoice.paidDate && (
                                <div>
                                  <p className="text-xs text-gray-500 font-medium">Paid Date</p>
                                  <p className="text-sm text-green-600 mt-1">{formatDate(invoice.paidDate)}</p>
                                </div>
                              )}
                              <div>
                                <p className="text-xs text-gray-500 font-medium">User Email</p>
                                <p className="text-sm text-gray-900 mt-1">
                                  {invoice.user?.email || 'N/A'}
                                </p>
                              </div>
                            </div>
                          </div>
                          
                          <div className="text-right ml-6">
                            <p className="text-2xl font-bold text-gray-900">{formatCurrency(invoice.price)}</p>
                            {invoice.status === 'Paid' && invoice.paidDate && (
                              <p className="text-xs text-green-600 mt-1">Paid on {formatDate(invoice.paidDate)}</p>
                            )}
                          </div>
                        </div>
                        
                        <div className="flex gap-2 mt-4 pt-4 border-t border-gray-100">
                          <button
                            onClick={() => setSelectedInvoice(invoice)}
                            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                          >
                            View Details
                          </button>
                          {invoice.status === 'Paid' && (
  <button 
    onClick={() => downloadReceipt(invoice)}
    className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
  >
    <Download className="w-4 h-4" />
    Download Receipt
  </button>
)}
                        </div>
                      {invoice.status === 'Unpaid' && (
  <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-center justify-between">
    <p className="text-sm text-amber-800">
      <Clock className="w-4 h-4 inline mr-1" />
      Payment pending
    </p>
    <button
      onClick={() => handlePayNow(invoice)}
      className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
    >
      Pay Now
    </button>
  </div>
)}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'history' && (
              <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                <div className="p-6 border-b border-gray-200">
                  <h2 className="text-lg font-semibold text-gray-900">Payment History</h2>
                  <p className="text-sm text-gray-500 mt-1">All completed payments</p>
                </div>
                
                {transactions.length === 0 ? (
                  <div className="p-12 text-center text-gray-500">
                    No payment history found
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {transactions.map((transaction) => (
                      <div key={transaction.id} className="p-6 hover:bg-gray-50 transition-colors">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-full flex items-center justify-center bg-green-100 text-green-600">
                              <ArrowUpRight className="w-5 h-5" />
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-900">{transaction.description}</p>
                              <p className="text-xs text-gray-500 mt-1">{formatDate(transaction.date)}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-lg font-semibold text-green-600">
                              {formatCurrency(transaction.amount)}
                            </p>
                            <p className="text-xs text-gray-500">payment</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Invoice Detail Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-screen overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-gray-900">Invoice Details</h2>
                <button
                  onClick={() => setSelectedInvoice(null)}
                  className="text-gray-400 hover:text-gray-600 text-2xl font-light"
                >
                  ×
                </button>
              </div>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Invoice Header */}
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-3xl font-bold text-gray-900">
                    #{selectedInvoice._id.slice(-8).toUpperCase()}
                  </h3>
                  <span className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(selectedInvoice.status)}`}>
                    {selectedInvoice.status}
                  </span>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500">Amount</p>
                  <p className="text-3xl font-bold text-gray-900">{formatCurrency(selectedInvoice.price)}</p>
                </div>
              </div>

              {/* User Information */}
              <div className="border-t border-gray-200 pt-6">
                <h4 className="text-sm font-semibold text-gray-900 mb-3">Bill To</h4>
                <p className="text-sm text-gray-900">{selectedInvoice.user?.email || 'N/A'}</p>
              </div>

              {/* Invoice Details */}
              <div className="border-t border-gray-200 pt-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-semibold text-gray-900">Created Date</p>
                    <p className="text-sm text-gray-600 mt-1">{formatDate(selectedInvoice.createdAt)}</p>
                  </div>
                  {selectedInvoice.paidDate && (
                    <div>
                      <p className="text-sm font-semibold text-gray-900">Paid Date</p>
                      <p className="text-sm text-green-600 mt-1">{formatDate(selectedInvoice.paidDate)}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-semibold text-gray-900">Status</p>
                    <p className="text-sm text-gray-600 mt-1">{selectedInvoice.status}</p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900">Invoice ID</p>
                    <p className="text-sm text-gray-600 mt-1">{selectedInvoice._id}</p>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="border-t border-gray-200 pt-6">
                <h4 className="text-sm font-semibold text-gray-900 mb-3">Description</h4>
                <p className="text-sm text-gray-600">
                  {selectedInvoice.description || 'Payment Invoice'}
                </p>
              </div>

              {/* Items */}
              <div className="border-t border-gray-200 pt-6">
                <h4 className="text-sm font-semibold text-gray-900 mb-3">Payment Details</h4>
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-2 text-sm font-semibold text-gray-900">Description</th>
                      <th className="text-right py-2 text-sm font-semibold text-gray-900">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="py-3 text-sm text-gray-600">
                        {selectedInvoice.description || 'Payment Invoice'}
                      </td>
                      <td className="py-3 text-sm text-gray-900 text-right font-medium">
                        {formatCurrency(selectedInvoice.price)}
                      </td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-gray-300">
                      <td className="py-3 text-sm font-semibold text-gray-900 text-right">Total</td>
                      <td className="py-3 text-lg font-bold text-gray-900 text-right">
                        {formatCurrency(selectedInvoice.price)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Payment Note */}
              {selectedInvoice.status === 'Unpaid' && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                  <p className="text-sm text-amber-900">
                    This invoice is pending payment. Please contact support for payment options.
                  </p>
                </div>
              )}
            </div>

            <div className="p-6 border-t border-gray-200 bg-gray-50 flex gap-3">
              <button
                onClick={() => setSelectedInvoice(null)}
                className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Close
              </button>
              {selectedInvoice.status === 'Paid' && (
  <button 
    onClick={() => downloadReceipt(selectedInvoice)}
    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
  >
    <Download className="w-4 h-4" />
    Download Receipt
  </button>
)}
            </div>
          </div>
        </div>
      )}
      {/* Payment Modal */}
{showPaymentModal && paymentInvoice && (
  <Elements stripe={stripePromise}>
    <PaymentModal
      invoice={paymentInvoice}
      onClose={() => {
        setShowPaymentModal(false);
        setPaymentInvoice(null);
      }}
      onSuccess={() => {
        setShowPaymentModal(false);
        setPaymentInvoice(null);
        fetchInvoices(); // Refresh invoices after payment
      }}
    />
  </Elements>
)}

    </div>
  );
};

export default InvoicePage;