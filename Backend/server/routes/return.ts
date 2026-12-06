import express from 'express'

import { db } from '@prisma/db'

import { getCachedUrl, setCachedUrl } from '@utils/redis'

const router = express.Router()

const CACHE_ENABLED = process.env.CACHE_ENABLED === 'true';

router.get('/:encodedUrl', async (req, res) => {
    try{
        const { encodedUrl } = req.params
    
        if(CACHE_ENABLED){
            const start = performance.now();
            const cachedUrl = await getCachedUrl(encodedUrl)
            console.log('Redis GET:', (performance.now() - start).toFixed(2), 'ms');
        
            if(cachedUrl){
                console.log('CACHE HIT:', encodedUrl);
                return res.redirect(302, cachedUrl)
            }
            console.log('CACHE MISS:', encodedUrl);
        }
    
        const record = await db.orm.public.Link.where({ shortCode: encodedUrl }).first()
    
        if(!record){
            return res.status(404).json('URL not found')
        }

        console.log('DATABASE QUERY:', encodedUrl);
    
        if(CACHE_ENABLED){
            void setCachedUrl(encodedUrl, record?.longUrl)
        }
        
        return res.redirect(302, record.longUrl)

    }catch(error){
        console.error('Redirect error:', error);
        return res.status(500).json('Internal server error');
    }
})

export default router