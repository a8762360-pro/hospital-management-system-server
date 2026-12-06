import { doctorsCollection } from "../../db/db.js";

const get_all_doctors = async (req, res) => {
    try {
        const result = await doctorsCollection.find().toArray();
        res.status(200).send(result);
    } catch (error) {
        res.status(500).send(error)
    }
}


const get_single_doctor = async (req, res) => {
    try {
        const id = req.params.id;
        const query = { _id: new ObjectId(id) };
        const result = await doctorsCollection.findOne(query);
        res.send(result);
    } catch (error) {
        res.send(error);

    }
}

export const doctors_controller = {
    get_all_doctors,
    get_single_doctor
}
