import { ai_chatbot_collection, usersCollection } from "../../db/db.js";
import bcrypt from "bcrypt"

const createUser = async (req, res) => {
    try {
        const { name, email, phone, password, role, image, age, gender, patientBlod, status, degree, bmdcRegNo, workplace, consultationFee, department, experience, firebaseUid, createdAt } = req.body;
        // console.log(req.body)
        // Password hash করা
        const hashedPassword = await bcrypt.hash(password, 12);

        if (role === "patient") {
            const patient_data = {
                uid: `${name}${phone}${email}${role || "user"}`,
                name,
                email,
                phone,
                password: hashedPassword,
                image,
                age,
                gender,
                patientBlod,
                role,
                status
            };
            console.log("data",patient_data)
            const result = await usersCollection.insertOne(patient_data);
           
            const ai_account = {
                chat_id: `ai${name}${phone}`,
                messages: []
            }

           await ai_chatbot_collection.insertOne(ai_account);

        //    console.log(data.uid)
            return res.status(201).send({
                success: true,
                message: "Patient registered successfully",
                insertedId: result
            });
        };


        res.status(400).send({
            success: false,
            message: "Invalid role"
        });

    } catch (error) {
        res.status(500).send({
            success: false,
            message: error.message
        });
    }
};

const getAllUsers = async (req, res) => {
    const result = await usersCollection.find().toArray();
    res.send(result);
    console.log(result)
}

const getSingleUser = async (req, res) => {
    const email = req.params.email;
    const result = await usersCollection.findOne({ email: email });
    res.send(result);
    console.log(email)
}




export const userController = {
    createUser, getAllUsers, getSingleUser
}