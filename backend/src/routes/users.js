import { Router } from "express"

const router = Router()

let users = [{
    id: 1,
    name: "VSP",
    username: "VSP",
    email: "VSP@example.com"
}, {
    id: 2,
    name: "vsp2",
    username: "vsp2",
    email: "vsp2@example.com"
}]
let nextId = 3

router.get("/", (req, res) => {
    res.json(users);
});

router.get("/:id", (req, res) => {
    const user = users.find((el) => el.id === Number(req.params.id))
    if (!user) {
        return res.status(404).json({ message: "user not found" })
    }
    res.json(user);
});

router.post("/", (req, res) => {
    const { name, username, email } = req.body
    users = [...users, {
        id: nextId++,
        name: name,
        username: username,
        email: email
    }]
    res.json(users)
})

router.put("/:id", (req, res) => {
    const { name, username, email } = req.body
    const user = users.find((el) => el.id === Number(req.params.id))
    if (!user) {
        return res.status(404).json({ message: "user not found" })
    }

    let updatedUser = {}
    users = users.map((el) => {
        if (el.id === Number(req.params.id)) {
            updatedUser = {
                id: el.id,
                name: name || el.name,
                username: username || el.username,
                email: email || el.email
            }
            return updatedUser
        } else {
            return el
        }
    })
    res.json({
        message: "user updated",
        updatedUser: updatedUser
    })
})

router.delete("/:id", (req, res) => {
    const user = users.find((el) => el.id === Number(req.params.id))
    if (!user) {
        return res.status(404).json({ message: "user not found" })
    }
    users = users.filter((el) => el.id !== Number(req.params.id))
    res.json({
        message: "Successfully deleted",
        users: users
    })
})

export default router
