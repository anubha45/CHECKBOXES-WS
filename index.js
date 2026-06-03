import http from 'node:http';
import path from 'node:path';

import express from 'express';  
import {Server} from 'socket.io';

import { publisher, subscriber, redis } from './redis-conncection.js';
import { checkPrime } from 'node:crypto';
import { time } from 'node:console';

const CHECKBOX_SIZE = 100;
const CHECKBOX_STATE_KEY = 'checkbox-state:v1';

const ratelimitingHashMap = new Map()

async function main(){
    
    const PORT = process.env.PORT ?? 8000;

    const app = express();
    const server = http.createServer(app);
    
    const io = new Server();
    io.attach(server);

    subscriber.subscribe('internal-server:checkbox:change');
    subscriber.on('message',(channel, message)=>{
        if(channel==='internal-server:checkbox:change'){
            const {index, checked}=JSON.parse(message);
            io.emit('server:checkbox:change',{index,checked});
        }
    })

    //io handlers
    io.on('connection',(socket)=>{
        console.log("Socket connected:", {id:socket.id });

        socket.on('client:checkbox:change', async (data)=>{
            console.log(`Socket: ${socket.id}:client:checkbox:change`,data);

            const lastOperationTime = await redis.get(`rate-limiting:${socket.id}`)
            if(lastOperationTime){
                const timeelapsed = Date.now()-lastOperationTime;
                if(timeelapsed<5.5*1000){
                    socket.emit('server:error',{error:`please wait`});
                    return;
                }
            }
            await redis.set(`rate-limiting:${socket.id}`, Date.now());

        const existingState = await redis.get(CHECKBOX_STATE_KEY);

        if(existingState){
            const remoteData = JSON.parse(existingState);
            remoteData[data.index] = data.checked;
            redis.set(CHECKBOX_STATE_KEY, JSON.stringify(remoteData))

        }else {
             await redis.set(CHECKBOX_STATE_KEY, JSON.stringify(new Array(CHECKBOX_SIZE).fill(false)))

        }
        await publisher.publish('internal-server:checkbox:change', JSON.stringify(data));
        })
    });

    //express setup
    app.use(express.static(path.resolve('./public')));
    app.get('/health', (req, res) => res.json({ healthy : true }));

    app.get('/checkboxes', async (req, res) => {
        const existingState = await redis.get(CHECKBOX_STATE_KEY);
        if(existingState){
            const remoteData = JSON.parse(existingState);
                return res.json({ checkboxes: remoteData });
        }
        return res.json({checkboxes : new Array(CHECKBOX_SIZE).fill(false)});
    });

    server.listen(PORT, () => {
        console.log(`Server is running on port http://localhost:${PORT}`);
    });
}
main();

