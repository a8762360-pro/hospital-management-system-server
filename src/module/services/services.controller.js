import { servicesCollection } from "../../db/db.js";

const get_services = async (req, res) => {
    try {
        const result = await servicesCollection.find().toArray();
        res.send(result);
    } catch (error) {
        res.send(error);
    }
}


export const services_controller = {
    get_services,
}