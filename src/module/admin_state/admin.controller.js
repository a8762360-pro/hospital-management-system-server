import { appointmentCollection, doctorsCollection, usersCollection } from "../../db/db.js";

const admin_get_data = async (req, res) => {
    try {
        const totalDoctors = await doctorsCollection.countDocuments();
        const totalPatients = await usersCollection.countDocuments({ role: 'patient' });
        const totalAppointments = await appointmentCollection.countDocuments();
        const total_patient = await usersCollection.find({ role: "patient" }).toArray();

        res.send({
            doctors: totalDoctors,
            patients: totalPatients,
            appointments: totalAppointments,
            patient: total_patient
            
        });
    } catch (error) {
        res.status(500).send({ message: "Error fetching stats", error: error.message });
    }
};


export const admin_sate = {
    admin_get_data
};