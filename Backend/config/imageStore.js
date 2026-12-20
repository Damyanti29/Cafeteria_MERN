// Where food pictures are kept.
//   Neon (DATABASE_URL set): in the "images" table, so they survive Render redeploys (Render's disk is temporary).
//   Local / MongoDB mode:    as files in Backend/uploads, like before.
// Pictures are always served from /images/<name>: the database is checked first, then the uploads folder,
// so the original menu pictures in Backend/uploads keep working without being copied.
import fs from 'fs'
import path from 'path'
import { randomBytes } from 'crypto'
import multer from 'multer'
import { storage } from './store.js'
import { createNeonModel } from './neonStore.js'

const UPLOADS_DIR = 'uploads'
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024

const imageModel = storage === 'neon'
    ? createNeonModel('images', { required: ['_id', 'mime', 'data'] })
    : null

// The picture type is read from the file's first bytes, not from what the browser claims,
// so only real JPG / PNG / WEBP / GIF files are stored and served.
const IMAGE_TYPES = [
    { mime: 'image/jpeg', ext: '.jpg', matches: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
    { mime: 'image/png', ext: '.png', matches: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
    { mime: 'image/gif', ext: '.gif', matches: (b) => b.subarray(0, 4).toString('latin1') === 'GIF8' },
    { mime: 'image/webp', ext: '.webp', matches: (b) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP' },
]
const detectType = (buffer) => IMAGE_TYPES.find((type) => buffer.length >= 12 && type.matches(buffer)) ?? null

// Reads the "image" field into memory (at most 2 MB) and checks it is a picture.
// Answers 400 with a clear message instead of passing a bad upload on.
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_IMAGE_BYTES, files: 1 } })
export const imageUpload = (req, res, next) => {
    upload.single('image')(req, res, (error) => {
        if (error) {
            const message = error.code === 'LIMIT_FILE_SIZE' ? 'Picture must be 2 MB or smaller' : 'Could not read the picture'
            return res.status(400).json({ success: false, message })
        }
        if (req.file && !detectType(req.file.buffer)) {
            return res.status(400).json({ success: false, message: 'Please upload a JPG, PNG, WEBP or GIF picture' })
        }
        next()
    })
}

// Stores an uploaded picture and returns its new name (used as food.image).
export const saveImage = async (file) => {
    const type = detectType(file.buffer)
    const name = `${Date.now()}-${randomBytes(4).toString('hex')}${type.ext}`
    if (imageModel) {
        await new imageModel({ _id: name, mime: type.mime, data: file.buffer, size: file.buffer.length, createdAt: new Date().toISOString() }).save()
    } else {
        await fs.promises.writeFile(path.join(UPLOADS_DIR, name), file.buffer)
    }
    return name
}

// Removes a picture from wherever it is (database and/or uploads folder). Missing pictures are ignored.
export const deleteImage = async (name) => {
    if (!name || path.basename(name) !== name) return
    if (imageModel) await imageModel.findByIdAndDelete(name).catch((error) => console.log('Could not delete picture:', error.message))
    await fs.promises.unlink(path.join(UPLOADS_DIR, name)).catch(() => {})
}

// GET /images/<name>: sends a picture stored in the database; otherwise lets the uploads folder answer.
export const serveImage = async (req, res, next) => {
    if (!imageModel) return next()
    try {
        const name = decodeURIComponent(req.path.slice(1))
        if (!name || name.includes('/')) return next()
        const image = await imageModel.findById(name)
        if (!image) return next()
        res.set({
            'Content-Type': image.mime,
            // A picture never changes under the same name (a new picture gets a new name), so browsers can keep it.
            'Cache-Control': 'public, max-age=31536000, immutable',
            'X-Content-Type-Options': 'nosniff',
        })
        res.send(image.data)
    } catch (error) {
        console.log('Could not load picture:', error.message)
        next()
    }
}
