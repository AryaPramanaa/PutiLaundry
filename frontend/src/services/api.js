const API_BASE_URL = 'http://localhost:5000/api'

// Helper function to get headers with token
const getHeaders = () => {
  const headers = { 'Content-Type': 'application/json' }
  const token = localStorage.getItem('token')
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }
  return headers
}

// Helper function to handle API responses
const handleResponse = async (response) => {
  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || `HTTP error! status: ${response.status}`)
  }
  return data
}

// USER ENDPOINTS
export const userAPI = {
  getAll: async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/user`, {
        headers: getHeaders()
      })
      return await handleResponse(response)
    } catch (error) {
      console.error('Error fetching users:', error)
      throw error
    }
  },
  getById: async (id) => {
    try {
      const response = await fetch(`${API_BASE_URL}/user/${id}`, {
        headers: getHeaders()
      })
      return await handleResponse(response)
    } catch (error) {
      console.error('Error fetching user:', error)
      throw error
    }
  },
  create: async (data) => {
    try {
      const response = await fetch(`${API_BASE_URL}/user`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data)
      })
      return await handleResponse(response)
    } catch (error) {
      console.error('Error creating user:', error)
      throw error
    }
  },
  update: async (id, data) => {
    try {
      const response = await fetch(`${API_BASE_URL}/user/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(data)
      })
      return await handleResponse(response)
    } catch (error) {
      console.error('Error updating user:', error)
      throw error
    }
  },
  delete: async (id) => {
    try {
      const response = await fetch(`${API_BASE_URL}/user/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      })
      return await handleResponse(response)
    } catch (error) {
      console.error('Error deleting user:', error)
      throw error
    }
  }
}

// LAYANAN ENDPOINTS
export const layananAPI = {
  getAll: async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/layanan`, {
        headers: getHeaders()
      })
      return await handleResponse(response)
    } catch (error) {
      console.error('Error fetching layanan:', error)
      throw error
    }
  },
  getById: async (id) => {
    try {
      const response = await fetch(`${API_BASE_URL}/layanan/${id}`, {
        headers: getHeaders()
      })
      return await handleResponse(response)
    } catch (error) {
      console.error('Error fetching layanan:', error)
      throw error
    }
  },
  create: async (data) => {
    try {
      const response = await fetch(`${API_BASE_URL}/layanan`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data)
      })
      return await handleResponse(response)
    } catch (error) {
      console.error('Error creating layanan:', error)
      throw error
    }
  },
  update: async (id, data) => {
    try {
      const response = await fetch(`${API_BASE_URL}/layanan/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(data)
      })
      return await handleResponse(response)
    } catch (error) {
      console.error('Error updating layanan:', error)
      throw error
    }
  },
  delete: async (id) => {
    try {
      const response = await fetch(`${API_BASE_URL}/layanan/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      })
      return await handleResponse(response)
    } catch (error) {
      console.error('Error deleting layanan:', error)
      throw error
    }
  }
}

// ORDER ENDPOINTS
export const orderAPI = {
  getAll: async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/order`, {
        headers: getHeaders()
      })
      return await handleResponse(response)
    } catch (error) {
      console.error('Error fetching orders:', error)
      throw error
    }
  },
  getById: async (id) => {
    try {
      const response = await fetch(`${API_BASE_URL}/order/${id}`, {
        headers: getHeaders()
      })
      return await handleResponse(response)
    } catch (error) {
      console.error('Error fetching order:', error)
      throw error
    }
  },
  create: async (data) => {
    try {
      const response = await fetch(`${API_BASE_URL}/order`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data)
      })
      return await handleResponse(response)
    } catch (error) {
      console.error('Error creating order:', error)
      throw error
    }
  },
  update: async (id, data) => {
    try {
      const response = await fetch(`${API_BASE_URL}/order/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(data)
      })
      return await handleResponse(response)
    } catch (error) {
      console.error('Error updating order:', error)
      throw error
    }
  },
  delete: async (id) => {
    try {
      const response = await fetch(`${API_BASE_URL}/order/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      })
      return await handleResponse(response)
    } catch (error) {
      console.error('Error deleting order:', error)
      throw error
    }
  }
}

// TRANSAKSI ENDPOINTS
export const transaksiAPI = {
  getAll: async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/transaksi`, {
        headers: getHeaders()
      })
      return await handleResponse(response)
    } catch (error) {
      console.error('Error fetching transaksi:', error)
      throw error
    }
  },
  getById: async (id) => {
    try {
      const response = await fetch(`${API_BASE_URL}/transaksi/${id}`, {
        headers: getHeaders()
      })
      return await handleResponse(response)
    } catch (error) {
      console.error('Error fetching transaksi:', error)
      throw error
    }
  },
  create: async (data) => {
    try {
      const response = await fetch(`${API_BASE_URL}/transaksi`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data)
      })
      return await handleResponse(response)
    } catch (error) {
      console.error('Error creating transaksi:', error)
      throw error
    }
  },
  update: async (id, data) => {
    try {
      const response = await fetch(`${API_BASE_URL}/transaksi/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(data)
      })
      return await handleResponse(response)
    } catch (error) {
      console.error('Error updating transaksi:', error)
      throw error
    }
  },
  delete: async (id) => {
    try {
      const response = await fetch(`${API_BASE_URL}/transaksi/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      })
      return await handleResponse(response)
    } catch (error) {
      console.error('Error deleting transaksi:', error)
      throw error
    }
  },
  getSummary: async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/transaksi/summary/stats`, {
        headers: getHeaders()
      })
      return await handleResponse(response)
    } catch (error) {
      console.error('Error fetching transaksi summary:', error)
      throw error
    }
  }
}

// ORDER DETAIL ENDPOINTS
export const orderDetailAPI = {
  getAll: async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/order-detail`, {
        headers: getHeaders()
      })
      return await handleResponse(response)
    } catch (error) {
      console.error('Error fetching order details:', error)
      throw error
    }
  },
  getByOrderId: async (orderId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/order/${orderId}/details`, {
        headers: getHeaders()
      })
      const data = await handleResponse(response)
      // Return array format
      return Array.isArray(data) ? data : (data.details || [])
    } catch (error) {
      console.error('Error fetching order details by order ID:', error)
      throw error
    }
  },
  create: async (data) => {
    try {
      const response = await fetch(`${API_BASE_URL}/order-detail`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(data)
      })
      return await handleResponse(response)
    } catch (error) {
      console.error('Error creating order detail:', error)
      throw error
    }
  },
  update: async (id, data) => {
    try {
      const response = await fetch(`${API_BASE_URL}/order-detail/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(data)
      })
      return await handleResponse(response)
    } catch (error) {
      console.error('Error updating order detail:', error)
      throw error
    }
  },
  delete: async (id) => {
    try {
      const response = await fetch(`${API_BASE_URL}/order-detail/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      })
      return await handleResponse(response)
    } catch (error) {
      console.error('Error deleting order detail:', error)
      throw error
    }
  }
}

// PAYMENT ENDPOINTS
export const paymentAPI = {
  create: async (transaksi_id) => {
    try {
      const response = await fetch(`${API_BASE_URL}/payment/create`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ transaksi_id })
      })
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        const errorMessage = errorData.message || errorData.error_messages?.[0] || `HTTP error! status: ${response.status}`
        throw new Error(errorMessage)
      }
      
      return await handleResponse(response)
    } catch (error) {
      console.error('Error creating payment:', error)
      throw error
    }
  },
  checkStatus: async (transaksi_id, order_id = null) => {
    try {
      let url = `${API_BASE_URL}/payment/status/${transaksi_id}`
      if (order_id) {
        url += `?order_id=${encodeURIComponent(order_id)}`
      }
      const response = await fetch(url, {
        headers: getHeaders()
      })
      return await handleResponse(response)
    } catch (error) {
      console.error('Error checking payment status:', error)
      throw error
    }
  }
}
