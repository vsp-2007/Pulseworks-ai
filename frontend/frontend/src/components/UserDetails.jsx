import { useEffect, useState } from "react";
import { useParams } from "react-router";
import api from "../api/client.js";

const UserDetails = () => {
    const { id } = useParams();
    const [data, setData] = useState({});

    useEffect(() => {
        api.get(`/users/${id}`).then((response) => setData(response.data));
    }, [id]);

    return (
        <>
            <div><b>UserDetails :</b></div>
            <div className="flex justify-center">
                <div>
                    <p><b>Name: </b>{data.name}</p>
                    <p><b>Username: </b>{data.username}</p>
                    <p><b>Email: </b>{data.email}</p>
                </div>
            </div>
        </>
    );
};

export default UserDetails;
