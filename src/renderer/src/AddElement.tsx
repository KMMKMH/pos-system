/* eslint-disable prettier/prettier */

import { Button, HStack, Input, VStack, Text } from '@chakra-ui/react'
import { LuArrowLeft, LuPlus } from 'react-icons/lu'
import { useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { UserSettings } from './types'
import { isNumeric } from './helpers'

const AddElement = (): JSX.Element => {

    const navigate = useNavigate();

    const [name, setName] = useState<string>("")
    const [category, setCategory] = useState<string>("")
    const [SN, setSN] = useState<string>("")
    const [quantity, setQuantity] = useState<string>("")
    const [priceLBP, setPriceLBP] = useState<string>("")
    const [price, setPrice] = useState<string>("")
    const [costLBP, setCostLBP] = useState<string>("")
    const [cost, setCost] = useState<string>("")
    const [success, setSuccess] = useState<string>()
    const [error, setError] = useState<string>()

    async function handleAddItem(): Promise<void> {
        try {
            const { ipcRenderer } = window.require("electron")
            if (!name || !category || !SN) {
                setError("Empty fields!")
                setTimeout(() => {
                    setError("")
                }, 2000)
                return
            }

            const strippedQuantity = quantity.replace(/,/g, "")
            const strippedPrice = price ? price.replace(/,/g, "") : priceLBP.replace(/,/g, "")
            const strippedCost = cost ? cost.replace(/,/g, "") : costLBP.replace(/,/g, "")

            if (!isNumeric(strippedQuantity) || !isNumeric(strippedPrice) || !isNumeric(strippedCost)) {
                setError("Quantity, price and cost must all be numberic values!")
                setTimeout(() => {
                    setError("")
                }, 2000)
                return
            }

            const finalQuantity = Number(strippedQuantity)
            const finalPrice = Number(strippedPrice)
            const finalCost = Number(strippedCost)

            if (finalQuantity <= 0 || finalPrice <= 0 || finalCost <= 0) {
                setError("Quantity, price and cost must all be greater than 0!")
                setTimeout(() => {
                    setError("")
                }, 2000)
                return
            }

            const settings: UserSettings[] = await ipcRenderer.invoke("db:get-settings")
            const data = {
                name,
                category,
                code: SN,
                quantity: Number(quantity),
                price: price ? finalPrice : (finalPrice / settings[0].exchange_rate),
                cost: cost ? finalCost : (finalCost / settings[0].exchange_rate),
            }

            const res = await ipcRenderer.invoke("db:add-item", data)

            if (res.success) {
                setSuccess("Success Adding Item!")
                setTimeout(() => {
                    navigate("/stock")
                }, 500)
            } else {
                setError("Error Adding Item!")
                setTimeout(() => {
                    setError("")
                }, 2000)
            }
        } catch (error) {
            console.error("INSERT ERROR:", error)
        }
    }

    return (
        <>
            <VStack w={"100%"} color={"blue.700"}>
                <HStack w={"100%"} h={75}>
                    <RouterLink to="/stock">
                        <HStack m={2} mr={'auto'} w={'auto'} p={2} bgColor={'blue.50'} borderRadius={10} focusRing={"none"} _hover={{ bg: "blue.100" }}>
                            <LuArrowLeft size={15} />
                            Back
                        </HStack>
                    </RouterLink>
                </HStack>
                <Input bg={"blue.50"} p={2} w={"90%"} borderRadius={10} focusRing={"none"} _focus={{ shadow: "sm" }} _placeholder={{ color: "blue.400" }} value={name} onChange={(e) => { setName(e.target.value) }} placeholder='Name' />
                <Input bg={"blue.50"} p={2} w={"90%"} borderRadius={10} focusRing={"none"} _focus={{ shadow: "sm" }} _placeholder={{ color: "blue.400" }} value={category} onChange={(e) => { setCategory(e.target.value) }} placeholder='Category' />
                <Input bg={"blue.50"} p={2} w={"90%"} borderRadius={10} focusRing={"none"} _focus={{ shadow: "sm" }} _placeholder={{ color: "blue.400" }} value={SN} onChange={(e) => { setSN(e.target.value) }} placeholder='Serial number' />
                <Input bg={"blue.50"} p={2} w={"90%"} borderRadius={10} focusRing={"none"} _focus={{ shadow: "sm" }} _placeholder={{ color: "blue.400" }} value={quantity} onChange={(e) => { setQuantity(e.target.value) }} placeholder='Quantity' />
                <HStack w={"90%"}>
                    <Input bg={"blue.50"} p={2} w={"full"} borderRadius={10} focusRing={"none"} _focus={{ shadow: "sm" }} _placeholder={{ color: "blue.400" }} value={price} onChange={(e) => { setPrice(e.target.value) }} placeholder='Price (in Dollars)' />
                    <Input bg={"blue.50"} p={2} w={"full"} borderRadius={10} focusRing={"none"} _focus={{ shadow: "sm" }} _placeholder={{ color: "blue.400" }} value={priceLBP} onChange={(e) => { setPriceLBP(e.target.value) }} placeholder='Price (in Lebanese pounds)' />
                </HStack>
                <HStack w={"90%"}>
                    <Input bg={"blue.50"} p={2} w={"full"} borderRadius={10} focusRing={"none"} _focus={{ shadow: "sm" }} _placeholder={{ color: "blue.400" }} value={cost} onChange={(e) => { setCost(e.target.value) }} placeholder='Cost (in Dollars)' />
                    <Input bg={"blue.50"} p={2} w={"full"} borderRadius={10} focusRing={"none"} _focus={{ shadow: "sm" }} _placeholder={{ color: "blue.400" }} value={costLBP} onChange={(e) => { setCostLBP(e.target.value) }} placeholder='Cost (in Lebanese pounds)' />
                </HStack>
                <HStack w={"100%"}>
                    <Button onClick={handleAddItem} m={2} ml={'auto'} mr={5} w={'auto'} p={2} bgColor={'blue.50'} borderRadius={10} _hover={{ bg: "blue.100" }}>
                        <LuPlus size={20} />
                        Add
                    </Button>
                </HStack>
                {success && <Text color={"green"} bg={"green.200"} p={3} borderRadius={10}>{success}</Text>}
                {error && <Text color={"red"} bg={"red.200"} p={3} borderRadius={10}>{error}</Text>}
            </VStack>
        </>
    )
}

export default AddElement