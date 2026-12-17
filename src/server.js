import Initdb from "./db/db.js";
import app from "./app.js"



const port = 3000;

const startServer = async () => {
    try {
        await Initdb();
        console.log("start server");
        app.listen(port, () => {
            console.log(`Example app listening on port ${port}`)
        })
    } catch (error) {
        console.log("failed run the server");

    }
    
}

startServer();