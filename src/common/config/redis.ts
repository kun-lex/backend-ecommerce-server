import { createClient } from 'redis'
import { env } from './env'


const { REDIS_URI } = env

export const redis = createClient({
    url: REDIS_URI
})