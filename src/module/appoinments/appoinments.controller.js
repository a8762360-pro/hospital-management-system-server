import { appointmentCollection } from "../../db/db.js";

const create_appoinment = async (req, res) => {
    try {
        const result = await appointmentCollection.insertOne(req.body);
        res.send(result);
    } catch (error) {
        res.send(error);

    }
};



const get_all_appoinments = async (req, res) => {
    try {
        const result = await appointmentCollection.find().toArray();
        res.send(result);
        console.log(result)
    } catch (error) {
        res.send(error);
    }
};


const get_single_appoinments = async (req, res) => {
    try {
        const email = req.params.email;
        console.log(req.headers.token)
        const result = await appointmentCollection.find({ email }).toArray();
        res.send(result);
    } catch (error) {
        res.send(error);

    }
};

const approve_appoinment = async (req, res) => {
    try {
        const id = req.params.id;
        const { status } = req.body;

        if (!ObjectId.isValid(id)) {
            return res.status(400).send({ message: "Invalid Appointment ID format" });
        }

        const query = { _id: new ObjectId(id) };
        const updateDoc = {
            $set: { status: status }
        };


        const result = await appointmentCollection.updateOne(query, updateDoc);
        res.send(result);

    } catch (error) {
        console.error("Error in /appoinments/:id route:", error);
        res.status(500).send({ message: "Internal server error", error: error.message });
    }
};


const delete_appoinment = async (req, res) => {
    try {
        const id = req.params.id;
        if (!ObjectId.isValid(id)) {
            return res.status(400).send({ message: "Invalid Appointment ID format" });
        }
        const query = { _id: new ObjectId(id) };
        const result = await appointmentCollection.deleteOne(query);
        res.send(result);
    } catch (error) {
        res.send(error);
        
    }
}


export const appoinments_controller = {
    create_appoinment,
    get_all_appoinments,
    get_single_appoinments,
    approve_appoinment,
    delete_appoinment
}