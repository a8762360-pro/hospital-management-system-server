import { newsCollection } from "../../db/db.js";

const get_all_news = async (req, res) => {
    try {
        const result = await newsCollection.find().toArray();
        res.send(result);
    } catch (error) {
        res.send(error);
    }
}


export const news_controller = {
    get_all_news,

}