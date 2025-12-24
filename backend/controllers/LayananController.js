import Layanan from '../models/LayananModel.js'

// GET all layanan
export const getLayanan = async (req, res) => {
  try {
    const layanan = await Layanan.find()
    res.status(200).json(layanan)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// GET layanan by ID
export const getLayananById = async (req, res) => {
  try {
    const layanan = await Layanan.findById(req.params.id)
    if (!layanan) return res.status(404).json({ message: 'Layanan not found' })
    res.status(200).json(layanan)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}

// CREATE layanan
export const createLayanan = async (req, res) => {
  const { nama_layanan, harga, satuan } = req.body

  // Validation
  if (!nama_layanan || nama_layanan.trim() === '') {
    return res.status(400).json({ message: 'nama_layanan is required' })
  }
  if (harga === undefined || harga === null) {
    return res.status(400).json({ message: 'harga is required' })
  }
  if (typeof harga !== 'number' || harga < 0) {
    return res.status(400).json({ message: 'harga must be a positive number' })
  }
  if (!satuan || satuan.trim() === '') {
    return res.status(400).json({ message: 'satuan is required' })
  }

  try {
    // Check if layanan with same name already exists
    const existingLayanan = await Layanan.findOne({ nama_layanan: nama_layanan.trim() })
    if (existingLayanan) {
      return res.status(400).json({ message: 'Layanan with this name already exists' })
    }

    const newLayanan = new Layanan({
      nama_layanan: nama_layanan.trim(),
      harga,
      satuan: satuan.trim()
    })

    await newLayanan.save()
    res.status(201).json({ message: 'Layanan created successfully', layanan: newLayanan })
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message })
    }
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Layanan with this name already exists' })
    }
    res.status(500).json({ message: error.message })
  }
}

// UPDATE layanan
export const updateLayanan = async (req, res) => {
  try {
    const { nama_layanan, harga, satuan } = req.body
    const updateFields = {}

    // Validate and add fields to update
    if (nama_layanan !== undefined) {
      if (!nama_layanan || nama_layanan.trim() === '') {
        return res.status(400).json({ message: 'nama_layanan cannot be empty' })
      }
      updateFields.nama_layanan = nama_layanan.trim()
    }

    if (harga !== undefined) {
      if (typeof harga !== 'number' || harga < 0) {
        return res.status(400).json({ message: 'harga must be a positive number' })
      }
      updateFields.harga = harga
    }

    if (satuan !== undefined) {
      if (!satuan || satuan.trim() === '') {
        return res.status(400).json({ message: 'satuan cannot be empty' })
      }
      updateFields.satuan = satuan.trim()
    }

    if (Object.keys(updateFields).length === 0) {
      return res.status(400).json({ message: 'No valid fields to update' })
    }

    // Check if nama_layanan conflicts with another layanan
    if (updateFields.nama_layanan) {
      const existingLayanan = await Layanan.findOne({ 
        nama_layanan: updateFields.nama_layanan,
        _id: { $ne: req.params.id }
      })
      if (existingLayanan) {
        return res.status(400).json({ message: 'Layanan with this name already exists' })
      }
    }

    const updatedLayanan = await Layanan.findByIdAndUpdate(
      req.params.id,
      updateFields,
      { new: true, runValidators: true }
    )

    if (!updatedLayanan) return res.status(404).json({ message: 'Layanan not found' })

    res.status(200).json({ message: 'Layanan updated successfully', layanan: updatedLayanan })
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message })
    }
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Layanan with this name already exists' })
    }
    res.status(500).json({ message: error.message })
  }
}

// DELETE layanan
export const deleteLayanan = async (req, res) => {
  try {
    const deletedLayanan = await Layanan.findByIdAndDelete(req.params.id)
    if (!deletedLayanan) return res.status(404).json({ message: 'Layanan not found' })

    res.status(200).json({ message: 'Layanan deleted successfully', layanan: deletedLayanan })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
}
