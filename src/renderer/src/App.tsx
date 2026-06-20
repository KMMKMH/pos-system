/* eslint-disable prettier/prettier */
import { Button, HStack, Input, Table, Text, VStack } from '@chakra-ui/react'
import { useEffect, useState } from 'react'
import { LuDollarSign, LuMinus, LuPlus, LuTrash } from 'react-icons/lu'
import { Currency, Item, UserSettings } from './types'
import { formatMoney } from './helpers'

function App(): JSX.Element {

  const [orderNumber, setOrderNumber] = useState<string>()
  const [items, setItems] = useState<Item[]>()
  const [filteredData, setFilteredData] = useState<Item[]>()
  const [itemsToSell, setItemsToSell] = useState<Item[]>([])
  const [search, setSearch] = useState<string>()
  const [quantity, setQuantity] = useState<number[]>([])
  const [total, setTotal] = useState<number>(0)
  const [totalCost, setTotalCost] = useState<number>(0)
  const [loading, setLoading] = useState<boolean>(false)
  const [currency, setCurrency] = useState<Currency>(Currency.USD)
  const [rate, setRate] = useState<number>(0)
  const [deleteModal, setDeleteModal] = useState<number | undefined>(undefined)
  const [modal, setModal] = useState<string | null>(null)
  const [success, setSuccess] = useState<string>()

  const getItems = async (): Promise<void> => {
    try {
      const { ipcRenderer } = window.require("electron")

      const data = {
        search: "",
        limit: 9999,
        offset: 0
      }
      const res = await ipcRenderer.invoke("db:get-items", data)
      setItems(res.rows)
      setFilteredData(res.rows)
      const settings: UserSettings[] = await ipcRenderer.invoke("db:get-settings")
      setRate(settings[0].exchange_rate)
      setCurrency(settings[0].currency_type)
    } catch (error) {
      console.error("FETCH ERROR:", error)
    }
  }

  useEffect(() => {
    if (itemsToSell && quantity) {
      let subTotal = 0
      let subTotalCost = 0
      itemsToSell.forEach((e, i) => {
        subTotal += e.price * quantity[i]
        subTotalCost += e.cost * quantity[i]
      })
      setTotal(subTotal)
      setTotalCost(subTotalCost)
    }
  }, [quantity, itemsToSell])

  const handleSearch = (e): void => {
    setSearch(e.target.value)
    if (items) {
      setFilteredData(items.filter((doc) => {
        return doc.code === e.target.value
      }))
    }
  }

  const handleSubmit = (e): void => {
    if (e.key === 'Enter') {
      if (filteredData && filteredData[0]) {
        if (filteredData[0].quantity <= 0) {
          setModal(`The item "${filteredData[0].name}" is empty in stock`)
        } else if (itemsToSell.includes(filteredData[0])) {
          handleAdd(itemsToSell.indexOf(filteredData[0]), filteredData[0].quantity)
        } else {
          setItemsToSell([...itemsToSell, filteredData[0]])
          quantity.push(1)
        }
      }
      setSearch("")
      setFilteredData([])
    }
  }

  const handleDelete = (i): void => {
    setItemsToSell(itemsToSell.filter((_item, index) => {
      return index != i
    }))
    setQuantity(quantity.filter((_item, index) => {
      return index != i
    }))
    setDeleteModal(undefined)
  }

  const handleAdd = (i, stock): void => {
    if (quantity[i] + 1 > stock) {
      setModal(`Insuffisient quantity in stock`)
    } else {
      setQuantity(prev => prev.map((item, index) => index == i ? quantity[i] + 1 : item))
    }
  }

  const handleRemove = (i): void => {
    if (quantity[i] - 1 <= 0) {
      handleDelete(i)
    } else {
      setQuantity(prev => prev.map((item, index) => index == i ? quantity[i] - 1 : item))
    }
  }

  const handleClear = (): void => {
    setSuccess(undefined)
    setTotal(0)
    setTotalCost(0)
    setItemsToSell([])
    setQuantity([])
  }

  const handlePrintReceipt = async (): Promise<void> => {
    try {
      const { ipcRenderer } = window.require("electron")

      const receiptData = {
        items: itemsToSell.map((item, index) => ({
          name: item.name,
          quantity: quantity[index],
          lineTotal: item.price * quantity[index],
          unitPrice: item.price
        })),
        total,
        currency,
        rate,
        orderNumber
      }

      handleClear()
      await ipcRenderer.invoke("pos:print-receipt", receiptData)
    } catch (error) {
      console.error("PRINT ERROR:", error)
    }
  }
  const handlePrintInvoice = async (): Promise<void> => {
    try {
      const { ipcRenderer } = window.require("electron")
      const invoiceData = {
        invoiceNumber: `INV-${orderNumber}`,
        date: new Date().toLocaleDateString(),
        currency,
        rate,
        items: itemsToSell.map((item, index) => ({
          name: item.name,
          category: item.category,
          code: item.code,
          quantity: quantity[index],
          unitPrice: item.price,
          lineTotal: item.price * quantity[index],
        })),
        total,
      }

      handleClear()
      await ipcRenderer.invoke("print-invoice", invoiceData)
    } catch (error) {
      console.error("PRINT ERROR:", error)
    }
  }

  const handlePay = async (): Promise<void> => {
    try {
      const { ipcRenderer } = window.require("electron")
      if (itemsToSell && itemsToSell.length > 0) {
        const orderNum = Date.now().toString()
        setOrderNumber(orderNum)
        setLoading(true)
        const order = {
          name: `Receipt-${orderNum}`,
          total_price: total,
          total_cost: totalCost
        }
        const res = await ipcRenderer.invoke("db:add-order", order)
        if (res.success) {
          itemsToSell.forEach(async (document, i) => {
            const newQuantity = document.quantity - quantity[i]
            const updateData = {
              id: document.id,
              quantity: newQuantity
            }
            const content = {
              id: res.id,
              code: document.code,
              quantity: quantity[i]
            }
            await ipcRenderer.invoke("db:update-quantity", updateData)
            await ipcRenderer.invoke("db:add-content", content)
          })
          setSuccess("Success Paying!")
          setLoading(false)
        } else {
          setSuccess(undefined)
          setLoading(false)
        }
      }
    } catch (error) {
      console.error("ORDER POST ERROR:", error)
    }
  }

  if (!items) {
    getItems()
  }

  return (
    <>
      {modal && (
        <VStack color={"blue.700"} fontWeight={"bold"} position={"absolute"} top={"200px"} borderRadius={"20px"} bg={"yellow.100"} shadow={"2xl"} w={"30%"} zIndex={3} gap={5}>
          <Text p={2} mt={10} w={"100%"} textAlign={"center"} borderRadius={10} _placeholder={{ color: "blue.400" }}>{modal}</Text>
          <HStack p={5}>
            <Button onClick={() => { setModal(null) }} _hover={{ bg: "red.100" }} color={"red"} p={2}>
              Close
            </Button>
          </HStack>
        </VStack>
      )}
      {deleteModal != undefined && (
        <VStack color={"blue.700"} fontWeight={"bold"} position={"absolute"} top={"200px"} borderRadius={"20px"} bg={"yellow.100"} shadow={"2xl"} w={"30%"} zIndex={2} gap={5}>
          <Text p={2} mt={10} w={"100%"} textAlign={"center"} borderRadius={10} _placeholder={{ color: "blue.400" }}>Are you sure you want to delete this item?</Text>
          <HStack gap={20} p={5}>
            <Button onClick={() => { setDeleteModal(undefined) }} _hover={{ bg: "blue.100" }} color={"blue"} p={2}>
              Close
            </Button>
            <Button onClick={() => { handleDelete(deleteModal) }} _hover={{ bg: "red.100" }} color={"red"} p={2}>
              Remove
            </Button>
          </HStack>
        </VStack>
      )}
      {success && (
        <VStack top={"300px"} zIndex={2} position={"absolute"} bg={"green.200"} borderRadius={10}>
          <Text color={"green"} p={3}>{success}</Text>
          <HStack>
            <Button loading={loading} onClick={handleClear} m={2} p={1} bgColor={'red.500'} fontSize={12} fontWeight={"bold"} color={"white"} borderRadius={10}>
              Close
            </Button>
            <Button loading={loading} onClick={handlePrintReceipt} m={2} p={1} bgColor={'green.500'} fontSize={12} fontWeight={"bold"} color={"white"} borderRadius={10}>
              Receipt
            </Button>
            <Button loading={loading} onClick={handlePrintInvoice} m={2} p={1} bgColor={'blue.500'} fontSize={12} fontWeight={"bold"} color={"white"} borderRadius={10}>
              Invoice
            </Button>
          </HStack>
        </VStack>
      )}
      <HStack h={75} w={"100%"} color={"blue.700"}>
        <HStack m={'auto'}>
          <LuDollarSign size={50} />
          <Text fontWeight={'bold'} fontSize={30} m={2}>
            Sell
          </Text>
        </HStack>
      </HStack>
      <VStack m={5} w={"100%"} h={"65%"} color={"blue.700"}>
        <Input bg={"blue.50"} p={2} w={"90%"} borderRadius={10} focusRing={"none"} _focus={{ shadow: "sm" }} value={search} onChange={handleSearch} onKeyDown={handleSubmit} placeholder='Serial Number' _placeholder={{ color: "blue.400" }} />
        <VStack overflowY={"scroll"} w={"100%"}>
          <Table.Root w={'90%'} borderWidth={2} borderColor={'blue.700'}>
            <Table.Header>
              <Table.Row borderWidth={2} borderColor={'blue.700'} bgColor={"yellow.200"}>
                <Table.ColumnHeader color={"blue.700"} textAlign="start">Index</Table.ColumnHeader>
                <Table.ColumnHeader color={"blue.700"} textAlign="center">Name</Table.ColumnHeader>
                <Table.ColumnHeader color={"blue.700"} textAlign="center">Category</Table.ColumnHeader>
                <Table.ColumnHeader color={"blue.700"} textAlign="center">SerialNumber</Table.ColumnHeader>
                <Table.ColumnHeader color={"blue.700"} textAlign="center">Quantity</Table.ColumnHeader>
                <Table.ColumnHeader color={"blue.700"} textAlign="center">Price</Table.ColumnHeader>
                <Table.ColumnHeader color={"green"} textAlign="center">Manipulate</Table.ColumnHeader>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {itemsToSell?.length && itemsToSell?.length > 0 ? itemsToSell?.map((_doc, index) => {
                const i = itemsToSell.length - 1 - index
                return (
                  <Table.Row key={index} bg={index % 2 == 0 ? "green.100" : "transparent"}>
                    <Table.Cell textAlign="start">{i}</Table.Cell>
                    <Table.Cell textAlign="center">{itemsToSell[i].name}</Table.Cell>
                    <Table.Cell textAlign="center">{itemsToSell[i].category}</Table.Cell>
                    <Table.Cell textAlign="center">{itemsToSell[i].code}</Table.Cell>
                    <Table.Cell textAlign="center">{quantity[i]}</Table.Cell>
                    <Table.Cell textAlign="center">{formatMoney(itemsToSell[i].price * quantity[i] * (currency === Currency.USD ? 1 : rate))} {currency}</Table.Cell>
                    <Table.Cell textAlign="center">
                      <Button onClick={() => { setDeleteModal(i) }} _hover={{ bg: "red.200" }}>
                        <LuTrash size={20} color='red' />
                      </Button>
                      <Button onClick={() => { handleRemove(i) }} _hover={{ bg: "red.200" }}>
                        <LuMinus size={20} color='red' />
                      </Button>
                      <Button onClick={() => { handleAdd(i, itemsToSell[i].quantity) }} _hover={{ bg: "green.200" }}>
                        <LuPlus size={20} color='green' />
                      </Button>
                    </Table.Cell>
                  </Table.Row>
                )
              }) : (
                <></>
              )}
            </Table.Body>
          </Table.Root>
        </VStack>
      </VStack>
      <HStack bg={"gray.300"} w={"90%"} h={"2px"}></HStack>
      <HStack mt={"auto"} mr={"auto"} ml={2} mb={"auto"} fontSize={30} fontWeight={"bold"} gap={200} color={"blue.700"}>
        <Text>
          Total:
        </Text>
        <Text>
          ${formatMoney(total)}
        </Text>
        <Text>
          {formatMoney(total * rate)} L.L.
        </Text>
      </HStack>
      <HStack bottom={"0"} right={"0"} w={"100%"} position={"fixed"}>
        <Button onClick={handleClear} m={2} ml={'auto'} p={10} bgColor={'red'} fontSize={20} fontWeight={"bold"} color={"white"} borderRadius={10}>
          Clear
        </Button>
        <Button loading={loading} onClick={handlePay} m={2} p={10} bgColor={'green.500'} fontSize={20} fontWeight={"bold"} color={"white"} borderRadius={10}>
          Pay
        </Button>
      </HStack>
    </>
  )
}

export default App
