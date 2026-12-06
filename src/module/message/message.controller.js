import { messagesCollection } from "../../db/db.js";

const send_message = async (req, res) => {
    try {
        const result = await messagesCollection.insertOne(req.body);
        res.send(result);
    } catch (error) {
        res.send(error);

    }
};


const delete_message = async (req, res) => {
    try {
        const id = req.params.id;
        const query = { _id: new ObjectId(id) };
        const result = await messagesCollection.deleteOne(query);
        res.send(result);
    } catch (error) {
        res.send(error);
    }
};


const get_all_message = async (req, res) => {
    try {
        const result = await messagesCollection.find().toArray();
        res.send(result);
    } catch (error) {
        res.send(error);
    }
}

export const message_controller = {
    send_message,
    delete_message,
    get_all_message
}