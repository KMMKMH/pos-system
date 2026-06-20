/* eslint-disable prettier/prettier */
import { HStack, VStack, Text, Table, Button, Input } from '@chakra-ui/react'
import { LuDatabase, LuEye, LuEyeClosed, LuFilterX, LuPen, LuPlus, LuPrinter, LuRefreshCw, LuTrash } from 'react-icons/lu'
import { useEffect, useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { Currency, Item, UserSettings } from './types'
import { formatMoney, isNumeric } from './helpers'

function Stock(): JSX.Element {

  const [count, setCount] = useState<number>(0)
  const [filteredData, setFilteredData] = useState<Item[]>()
  const [modal, setModal] = useState<boolean>(false)
  const [deleteModal, setDeleteModal] = useState<boolean>(false)
  const [currency, setCurrency] = useState<Currency>(Currency.USD)
  const [rate, setRate] = useState<number>(0)
  const [docID, setDocID] = useState<number>(0)
  const [passwordModal, setPasswordModal] = useState<boolean>(true)
  const [password, setPassword] = useState<string>("")
  const [editError, setEditError] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [hashedPassword, setHashedPassword] = useState<string>("")
  const [hashed, setHashed] = useState<boolean>(true)
  const [offset, setOffset] = useState<number>(0)
  const [search, setSearch] = useState<string>("")
  const [rowsCount, setRowsCount] = useState<number | undefined>(undefined)
  const [newQuatity, setNewQuatity] = useState<string>("")
  const [newPrice, setNewPrice] = useState<string>("")
  const [newCost, setNewCost] = useState<string>("")

  const handleAuthentication = async (): Promise<void> => {
    try {
      const { ipcRenderer } = window.require('electron')
      const res = await ipcRenderer.invoke('is-authenticated')
      if (res) {
        setPasswordModal(false)
      } else {
        setPasswordModal(true)
        return
      }
    } catch (error) {
      console.error('AUTHENTICATION ERROR:', error)
    }
  }

  const handlePasswordSubmit = (e): void => {
    if (e.key === 'Enter') {
      handlePassword()
    }
  }

  const handlePassword = async (): Promise<void> => {
    try {
      if (!password) {
        setPasswordError("Password cannot be empty!")
        setTimeout(() => {
          setPasswordError(null)
        }, 1000)
        return
      }

      const { ipcRenderer } = window.require('electron')
      const data = {
        password,
        hashedPassword
      }
      const res = await ipcRenderer.invoke('db:check-password', data)

      if (res) {
        setPassword("")
        setHashedPassword("")
        setPasswordModal(false)
        getItems()
      } else {
        setPasswordError("Incorrect password!")
        setTimeout(() => {
          setPasswordError(null)
        }, 1000)
        return
      }
    } catch (error) {
      console.error('PASSWORD ERROR:', error)
    }
  }

  const getSettings = async (): Promise<void> => {
    try {
      const { ipcRenderer } = window.require("electron")
      const settings: UserSettings[] = await ipcRenderer.invoke("db:get-settings")
      setCurrency(settings[0].currency_type)
      setRate(settings[0].exchange_rate)
      setHashedPassword(settings[0].password ?? "")
      setRowsCount(settings[0].rows_per_page)
    } catch (error) {
      console.error("FETCH SETTINGS ERROR:", error)
    }
  }

  const getItems = async (search = ""): Promise<void> => {
    try {
      const { ipcRenderer } = window.require("electron")
      const searchData = {
        search,
        offset,
        limit: rowsCount
      }
      const res = await ipcRenderer.invoke("db:get-items", searchData)
      setFilteredData(res.rows)
      setCount(res.count)
    } catch (error) {
      console.error("FETCH ERROR:", error)
    }
  }

  const handleRefresh = (): void => {
    if (passwordModal) {
      return
    }
    getItems(search)
  }

  const clearSearch = (): void => {
    setSearch("")
    if (offset === 0) {
      getItems()
    }
    setOffset(0)
  }

  const handleSearch = (): void => {
    if (offset === 0) {
      getItems(search)
    }
    setOffset(0)
  }

  const handleDelete = async (docID): Promise<void> => {
    try {
      const { ipcRenderer } = window.require("electron")
      await ipcRenderer.invoke("db:delete-item", docID)
      setDeleteModal(false)
      getItems(search)
      setDocID(0)
    } catch (error) {
      console.error("DELETE ERROR:", error)
    }
  }

  const openModal = (docID, modal): void => {
    switch (modal) {
      case 0: {
        setDeleteModal(true)
        break
      }
      case 1: {
        setModal(true)
      }
    }
    setDocID(docID)
  }

  const handleEdit = async (docID): Promise<void> => {
    try {
      const { ipcRenderer } = window.require("electron")
      const exchange = currency === Currency.USD ? 1 : rate
 
      const quantity = newQuatity.replace(/,/g, "");
      const cost = newCost.replace(/,/g, "");
      const price = newPrice.replace(/,/g, "");

      if (!isNumeric(quantity) || !isNumeric(cost) || !isNumeric(price)) {
        setEditError("All values must be numbers!")
        setTimeout(() => {
          setEditError("")
        }, 1000)
        return
      }

      if (Number(quantity) <= 0 || Number(cost) <= 0 || Number(price) <= 0) {
        setEditError("All values must be greater than 0!")
        setTimeout(() => {
          setEditError("")
        }, 1000)
        return
      }

      const data = {
        id: docID,
        quantity: Number(quantity),
        cost: Number(cost) / exchange,
        price: Number(price) / exchange
      }
      const res = await ipcRenderer.invoke("db:update-item", data)
      if (res.success) {
        setModal(false)
        getItems(search)
        setDocID(0)
      }
    } catch (error) {
      console.error("UPDATE ERROR:", error)
    }
  }

  const printData = async (name, price, code): Promise<void> => {
    try {
      const { ipcRenderer } = window.require("electron")

      const data = [
        { type: "text", value: name, style: { fontWeight: "700", textAlign: "center", fontSize: "12px" } },
        { type: "text", value: (currency === Currency.LBP ? ((Number(price) * rate) + "LBP") : (Number(price) + "$")), style: { fontWeight: "700", textAlign: "center", fontSize: "15px" } },
        { type: 'barCode', value: code, height: 25, width: 2, displayValue: true, fontSize: 10 }
      ]

      const options = {
        preview: false,
        margin: "0 0 0 0",
        copies: 1,
        printerName: "Xprinter XP-365B",
        boolean: false,
        silent: false
      }

      await ipcRenderer.invoke("pos:print", data, options)
    } catch (error) {
      console.error("PRINT ERROR:", error)
    }
  }

  useEffect(() => {
    getSettings()
    handleAuthentication()
  }, [])

  useEffect(() => {
    const exchange = currency === Currency.USD ? 1 : rate
    const cost = filteredData?.filter((doc) => { return doc.id == docID })?.[0]?.cost || 0
    const price = filteredData?.filter((doc) => { return doc.id == docID })?.[0]?.price || 0
    const quantity = filteredData?.filter((doc) => { return doc.id == docID })?.[0]?.quantity.toString() || ""
    setNewCost(formatMoney(cost * exchange))
    setNewPrice(formatMoney(price * exchange))
    setNewQuatity(quantity)
  }, [docID])

  useEffect(() => {
    if (!passwordModal && rowsCount) {
      getItems(search)
    }
  }, [offset, rowsCount, passwordModal])


  return (
    <>
      {passwordModal && (
        <VStack color={"blue.700"} fontWeight={"bold"} position={"absolute"} top={"100px"} borderRadius={"20px"} bg={"yellow.100"} shadow={"2xl"} h={"60%"} w={"70%"} zIndex={2} gap={5}>
          <Text p={2} mt={"auto"} w={"100%"} textAlign={"center"} borderRadius={10} _placeholder={{ color: "blue.400" }}>Please enter the password</Text>
          <HStack w={"30%"} mb={"auto"}>
            <Input onKeyDown={handlePasswordSubmit} type={hashed ? "password" : "text"} textAlign={"start"} bg={"blue.50"} p={2} borderRadius={10} focusRing={"none"} _focus={{ shadow: "sm" }} placeholder='Password' _placeholder={{ color: "blue.400" }} value={password} onChange={(e) => { setPassword(e.target.value) }} />
            <Button onClick={() => { setHashed(!hashed) }} p={1} bgColor={hashed ? 'blue.500' : 'blue.700'} fontSize={12} fontWeight={"bold"} color={"white"} borderRadius={10}>
              {hashed ? (
                <LuEyeClosed />
              ) : (
                <LuEye />
              )}
            </Button>
          </HStack>
          {passwordError && <Text zIndex={3} top={"250px"} position={"absolute"} color={"red"} bg={"red.200"} p={3} borderRadius={10}>{passwordError}</Text>}
          <HStack p={5}>
            <Button onClick={handlePassword} _hover={{ bg: "green.100" }} color={"green"} p={2}>
              Enter
            </Button>
          </HStack>
        </VStack>
      )}
      {modal && (
        <VStack color={"blue.700"} fontWeight={"bold"} position={"absolute"} top={"200px"} borderRadius={"20px"} bg={"yellow.100"} shadow={"2xl"} w={"30%"} zIndex={2} gap={5}>
          <Text p={2} mt={10} w={"100%"} textAlign={"center"} borderRadius={10} _placeholder={{ color: "blue.400" }}>How would you like to edit this item?</Text>
          <HStack w={"80%"}>
            <Text w={"40%"} textWrap={"nowrap"} borderRadius={10} _placeholder={{ color: "blue.400" }}>New quantity: </Text>
            <Input w={"60%"} textAlign={"center"} bg={"blue.50"} p={2} borderRadius={10} focusRing={"none"} _focus={{ shadow: "sm" }} placeholder='New quantity' _placeholder={{ color: "blue.400" }} value={newQuatity} onChange={(e) => { setNewQuatity(e.target.value) }} />
          </HStack>
          <HStack w={"80%"}>
            <Text w={"40%"} textWrap={"nowrap"} borderRadius={10} _placeholder={{ color: "blue.400" }}>New cost ({currency}): </Text>
            <Input w={"60%"} textAlign={"center"} bg={"blue.50"} p={2} borderRadius={10} focusRing={"none"} _focus={{ shadow: "sm" }} placeholder='New cost' _placeholder={{ color: "blue.400" }} value={newCost} onChange={(e) => { setNewCost(e.target.value) }} />
          </HStack>
          <HStack w={"80%"}>
            <Text w={"40%"} textWrap={"nowrap"} borderRadius={10} _placeholder={{ color: "blue.400" }}>New price ({currency}): </Text>
            <Input w={"60%"} textAlign={"center"} bg={"blue.50"} p={2} borderRadius={10} focusRing={"none"} _focus={{ shadow: "sm" }} placeholder='New price' _placeholder={{ color: "blue.400" }} value={newPrice} onChange={(e) => { setNewPrice(e.target.value) }} />
          </HStack>
          {editError && <Text zIndex={3} top={"250px"} position={"absolute"} color={"red"} bg={"red.200"} p={3} borderRadius={10}>{editError}</Text>}
          <HStack gap={100} p={5}>
            <Button onClick={() => { setModal(false); setDocID(0) }} _hover={{ bg: "blue.100" }} color={"blue"} p={2}>
              Close
            </Button>
            <Button onClick={() => { handleEdit(docID) }} _hover={{ bg: "green.100" }} color={"green"} p={2}>
              Save
            </Button>
          </HStack>
        </VStack>
      )}
      {deleteModal && (
        <VStack color={"blue.700"} fontWeight={"bold"} position={"absolute"} top={"200px"} borderRadius={"20px"} bg={"yellow.100"} shadow={"2xl"} w={"30%"} zIndex={2} gap={5}>
          <Text p={2} mt={10} w={"100%"} textAlign={"center"} borderRadius={10} _placeholder={{ color: "blue.400" }}>Are you sure you want to delete this item?</Text>
          <HStack gap={20} p={5}>
            <Button onClick={() => { setDeleteModal(false); setDocID(0) }} _hover={{ bg: "blue.100" }} color={"blue"} p={2}>
              Close
            </Button>
            <Button onClick={() => { handleDelete(docID) }} _hover={{ bg: "red.100" }} color={"red"} p={2}>
              Delete
            </Button>
          </HStack>
        </VStack>
      )}
      <HStack h={75} w={"100%"} color={"blue.700"}>
        <HStack mr={'auto'} w={150}>
          <Button m={2} w={'auto'} p={2} bgColor={'blue.50'} borderRadius={10} onClick={handleRefresh} _hover={{ bg: "blue.100" }}>
            <LuRefreshCw size={20} />
          </Button>
        </HStack>
        <HStack m={'auto'}>
          <LuDatabase size={50} />
          <Text fontWeight={'bold'} fontSize={30} m={2}>
            Storage
          </Text>
        </HStack>
        <HStack ml={'auto'} w={151}>
          <RouterLink to={passwordModal ? "/stock" : "/add"}>
            <HStack m={2} w={'auto'} p={2} bgColor={'blue.50'} borderRadius={10} focusRing={"none"} _hover={{ bg: "blue.100" }}>
              <LuPlus size={20} />
              Add element
            </HStack>
          </RouterLink>
        </HStack>
      </HStack>
      <VStack m={5} w={"100%"} h={"75%"} color={"blue.700"}>
        <HStack w={"90%"}>
          <Input onKeyDown={(e) => { if (e.key === 'Enter') handleSearch() }} bg={"blue.50"} p={2} w={"90%"} borderRadius={10} focusRing={"none"} _focus={{ shadow: "sm" }} placeholder='Search by Name, Code or Category' _placeholder={{ color: "blue.400" }} value={search} onChange={(e) => { setSearch(e.target.value) }} />
          <Button onClick={() => { clearSearch() }} mx={2} p={5} bgColor={'blue.500'} _hover={{ bg: "blue.700" }} fontSize={15} fontWeight={"bold"} color={"white"} borderRadius={10}>
            <LuFilterX />
          </Button>
        </HStack>
        <VStack overflowY={"scroll"} h={"80%"} w={"100%"}>
          <Table.Root w={'90%'} borderWidth={2} borderColor={'blue.700'}>
            <Table.Header>
              <Table.Row borderWidth={2} borderColor={'blue.700'}>
                <Table.ColumnHeader color={"blue.700"} textAlign="start">Name</Table.ColumnHeader>
                <Table.ColumnHeader color={"blue.700"} textAlign="center">Category</Table.ColumnHeader>
                <Table.ColumnHeader color={"blue.700"} textAlign="center">SerialNumber</Table.ColumnHeader>
                <Table.ColumnHeader color={"blue.700"} textAlign="center">Quantity</Table.ColumnHeader>
                <Table.ColumnHeader color={"blue.700"} textAlign="center">Cost</Table.ColumnHeader>
                <Table.ColumnHeader color={"blue.700"} textAlign="center">Price</Table.ColumnHeader>
                <Table.ColumnHeader color={"green"} textAlign="center">Manipulate</Table.ColumnHeader>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {filteredData?.length && filteredData?.length > 0 ? filteredData?.slice(0, rowsCount).map((doc, index) => (
                <Table.Row key={index} bg={docID === doc.id ? "yellow" : index % 2 == 0 ? "blue.50" : "transparent"}>
                  <Table.Cell textAlign="start">{doc.name}</Table.Cell>
                  <Table.Cell textAlign="center">{doc.category}</Table.Cell>
                  <Table.Cell textAlign="center">{doc.code}</Table.Cell>
                  <Table.Cell textAlign="center">{doc.quantity}</Table.Cell>
                  <Table.Cell textAlign="center">{formatMoney(currency === Currency.USD ? doc.cost : (doc.cost * rate))} {currency}</Table.Cell>
                  <Table.Cell textAlign="center">{formatMoney(currency === Currency.USD ? doc.price : (doc.price * rate))} {currency}</Table.Cell>
                  <Table.Cell textAlign="center">
                    <Button onClick={() => { openModal(doc.id, 0) }} _hover={{ bg: "red.100" }}>
                      <LuTrash size={20} color='red' />
                    </Button>
                    <Button onClick={() => { openModal(doc.id, 1) }} _hover={{ bg: "green.100" }}>
                      <LuPen size={20} color='green' />
                    </Button>
                    <Button onClick={() => { printData(doc.name, doc.price, doc.code) }} _hover={{ bg: "blue.100" }}>
                      <LuPrinter size={20} color='blue' />
                    </Button>
                  </Table.Cell>
                </Table.Row>
              )) : (
                <></>
              )}
            </Table.Body>
          </Table.Root>
        </VStack>
        <HStack>
          <Button onClick={() => { setOffset(offset <= rowsCount! ? 0 : (offset - rowsCount!)) }} mx={2} w={"100px"} p={5} bgColor={'blue.500'} _hover={{ bg: "blue.700" }} fontSize={15} fontWeight={"bold"} color={"white"} borderRadius={10}>
            Previous
          </Button>
          <Text fontWeight={"bold"} color={"blue.700"}>{(offset / rowsCount!) + 1}</Text>
          <Button onClick={() => { setOffset(Math.ceil(count / rowsCount!) > ((offset / rowsCount!) + 1) ? (offset + rowsCount!) : offset) }} mx={2} w={"100px"} p={5} bgColor={'blue.500'} _hover={{ bg: "blue.700" }} fontSize={15} fontWeight={"bold"} color={"white"} borderRadius={10}>
            Next
          </Button>
        </HStack>
      </VStack>
    </>
  )
}

export default Stock