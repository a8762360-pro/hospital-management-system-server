import { usersCollection } from "../../db/db.js";

const get_patients = async (req, res) => {
    try {
        const result = await usersCollection.find({ role: "patient" }).toArray();
        res.send(result);

    } catch (error) {

        res.send(error);
    }
}


export const patient_controller = {
    get_patients
}