import { app } from './app';
import dotenv from 'dotenv';
dotenv.config();

const PORT = Number(process.env.PORT) || 4000;

app.listen(PORT, () => {
    console.log(`Server (single instance) running on port ${PORT}`);
});
