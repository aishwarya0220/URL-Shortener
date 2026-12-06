import express from 'express'

import { db } from '@prisma/db'

import { getCachedUrl, setCachedUrl } from '@utils/redis'

const router = express.Router()

const CACHE_ENABLED = process.env.CACHE_ENABLED === 'true';

router.get('/:encodedUrl', async (req, res) => {
    
    const { encodedUrl } = req.params

    if(CACHE_ENABLED){
        const cachedUrl = await getCachedUrl(encodedUrl)
    
        if(cachedUrl){
            return res.redirect(302, cachedUrl)
        }
    }

    const record = await db.orm.public.Link.where({ shortCode: encodedUrl }).first()

    if(!record){
        return res.status(404).json('URL not found')
    }

    if(CACHE_ENABLED){
        await setCachedUrl(encodedUrl, record?.longUrl)
    }
    
    return res.redirect(302, record.longUrl)
})

export default router