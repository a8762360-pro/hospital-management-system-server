import { categoriesCollection } from "../../db/db.js";

const get_categories = async (req, res) => {
    try {
        const result = await categoriesCollection.find().toArray();
        res.send(result);
    } catch (error) {

        res.send(error);
    }
};


export const categories_controller = {
    get_categories
};