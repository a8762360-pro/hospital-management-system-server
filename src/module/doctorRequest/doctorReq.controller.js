import { doctorsCollection, doctorSignupRequestCollection, usersCollection } from "../../db/db.js";
import admin from "firebase-admin";
import bcrypt from "bcrypt";
import { ObjectId } from "mongodb";

const postDoctorRuquest = async (req, res) => {
    try {
        const doctorData = req.body;
        console.log(doctorData)
        const result = await doctorSignupRequestCollection.insertOne(doctorData);
        res.send(result);
    } catch (error) {
        res.send(error);
    }
};

const getAllDoctorRequest = async (req, res) => {
    try {
        const result = await doctorSignupRequestCollection.find().toArray();
        res.send(result);
    } catch (error) {
        res.send(error);
    }
};


const getSingleDoctorReq = async (req, res) => {
    try {
        const id = req.params.id;
        const query = { _id: new ObjectId(id) };
        const result = await doctorSignupRequestCollection.findOne(query);
        res.send(result);
    } catch (error) {
        res.send(error);

    }
}


const approveDoctorRequest = async (req, res) => {
    try {
        const { id } = req.params;

        // 1. বৈধ ID যাচাই ও রিকোয়েস্ট খোঁজা
        const query = ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { _id: id };
        const doctorRequest = await doctorSignupRequestCollection.findOne(query);

        if (!doctorRequest) {
            return res.status(404).json({
                success: false,
                message: "Doctor request not found",
            });
        }

        const {
            _id,
            password,
            role,
            ...restInfo
        } = doctorRequest;

        const { name, email, image } = restInfo;

        // 2. Firebase ইউজার তৈরি বা বিদ্যমান ইউজার আনা
        let firebaseUser;
        try {
            const createPayload = {
                email,
                displayName: name,
                ...(image ? { photoURL: image } : {}),
                ...(password ? { password } : {}),
            };

            firebaseUser = await admin.auth().createUser(createPayload);
        } catch (authError) {
            if (authError.code === "auth/email-already-exists") {
                firebaseUser = await admin.auth().getUserByEmail(email);
            } else {
                throw authError;
            }
        }

        const hashed_password = await bcrypt.hash(password, 9);

        // 3. পরিষ্কার Doctor অবজেক্ট তৈরি (password ও পুরনো _id বাদ দিয়ে)
        const doctorProfile = {
            ...restInfo,
            password: hashed_password,
            role: role || "doctor",
            firebaseUid: firebaseUser.uid,
            status: "active",
            approvedAt: new Date(),
        };

        // 4. doctors এবং users কালেকশনে সেভ করা (users-এ ইমেইল অনুযায়ী upsert যাতে ডুপ্লিকেট না হয়)
        const doctorResult = await doctorsCollection.insertOne({ ...doctorProfile });

        await usersCollection.updateOne(
            { email },
            {
                $set: {
                    ...doctorProfile,
                    updatedAt: new Date(),
                },
                $setOnInsert: {
                    createdAt: new Date(),
                },
            },
            { upsert: true }
        );

        // 5. Pending রিকোয়েস্ট ডিলিট করা
        await doctorSignupRequestCollection.deleteOne(query);

        return res.status(200).json({
            success: true,
            message: "Doctor approved, Firebase account ready, and moved to collections successfully",
            uid: firebaseUser.uid,
            doctorId: doctorResult.insertedId,
        });
    } catch (error) {
        console.error("Error approving doctor request:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to approve doctor request",
            error: error.message,
        });
    }
};



const deleteDoctorRequest = async (req, res) => {
    try {
        const id = req.params.id;
        const query = { _id: new ObjectId(id) };
        const result = await doctorSignupRequestCollection.deleteOne(query);
        res.send(result);
    } catch (error) {
        res.send(error);

    }
}


const doctorStatusUpdate = async (req, res) => {
    try {
        const id = req.params.id;
        const status = req.body.status;   // client থেকে আসা status
        const query = { _id: new ObjectId(id) };
        const updateDoc = {
            $set: {
                status: status   // এখানে status ব্যবহার করো
            },
        };
        const result = await doctorSignupRequestCollection.updateOne(query, updateDoc);
        res.send(result);
    } catch (error) {
        res.send(error);

    }
}


export const doctor_request_controller = {
    postDoctorRuquest, getAllDoctorRequest, getSingleDoctorReq,
    approveDoctorRequest, deleteDoctorRequest, doctorStatusUpdate
}