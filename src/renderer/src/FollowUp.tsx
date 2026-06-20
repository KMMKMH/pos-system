/* eslint-disable prettier/prettier */
import { HStack, VStack, Text, Table, Button, Input } from '@chakra-ui/react'
import { LuChartNoAxesCombined, LuFilterX, LuRefreshCw } from 'react-icons/lu'
import { useEffect, useState } from 'react'
import { Content, ContentItem, Currency, Item, Receipt, UserSettings } from './types'
import { formatMoney } from './helpers'

function FollowUp(): JSX.Element {

  const [count, setCount] = useState<number>(0)
  const [filteredData, setFilteredData] = useState<Receipt[]>()
  const [search, setSearch] = useState<string>("")
  const [currency, setCurrency] = useState<Currency>(Currency.USD)
  const [rate, setRate] = useState<number>(0)
  const [total, setTotal] = useState<number>(0)
  const [totalCost, setTotalCost] = useState<number>(0)
  const [modal, setModal] = useState<boolean>(false)
  const [receiptId, setReceiptId] = useState<number>(0)
  const [content, setContent] = useState<ContentItem[]>([])
  const [offset, setOffset] = useState<number>(0)
  const [rowsCount, setRowsCount] = useState<number | undefined>(undefined)
  const [totalReceipt, setTotalReceipt] = useState<number>(0)
  const [totalReceiptCost, setTotalReceiptCost] = useState<number>(0)
  const [totalReceiptGain, setTotalReceiptGain] = useState<number>(0)

  useEffect(() => {
    const getContents = async (): Promise<void> => {
      if (receiptId) {
        try {
          setContent([])
          setTotalReceipt(0)
          setTotalReceiptCost(0)
          setTotalReceiptGain(0)
          const { ipcRenderer } = window.require("electron")
          const rows: Content[] = await ipcRenderer.invoke("db:get-contents", receiptId)
          rows.forEach(async (row) => {
            const item: Item = (await ipcRenderer.invoke("db:get-item", row.content_code))[0]
            const data: ContentItem = {
              id: item ? item.id : 0,
              name: item ? item.name : "Not found",
              category: item ? item.category : "Not found",
              code: row.content_code,
              quantity: row.content_quantity,
              price: item ? item.price : 0,
              cost: item ? item.cost : 0,
              total_price: item ? row.content_quantity * item.price : 0,
              total_cost: item ? row.content_quantity * item.cost : 0
            }
            const cost = item ? row.content_quantity * item.cost : 0
            const price = item ? row.content_quantity * item.price : 0
            setContent((prev) => [...prev, data])
            setTotalReceipt((prev) => prev + price)
            setTotalReceiptCost((prev) => prev + cost)
            setTotalReceiptGain((prev) => prev + (price - cost))
          })
        } catch (error) {
          console.error("RECEIPT CONTENT ERROR:", error)
        }
      }
    }

    getContents()
  }, [receiptId])

  const getSettings = async (): Promise<void> => {
    try {
      const { ipcRenderer } = window.require("electron")
      const settings: UserSettings[] = await ipcRenderer.invoke("db:get-settings")
      setCurrency(settings[0].currency_type)
      setRate(settings[0].exchange_rate)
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
      const res = await ipcRenderer.invoke("db:get-history", searchData)
      setFilteredData(res.rows)
      setCount(res.count)
    } catch (error) {
      console.error("HISTORY ERROR:", error)
    }
  }

  const handleRefresh = (): void => {
    getItems(search)
  }

  useEffect(() => {
    let subTotal = 0
    let subTotalCost = 0
    filteredData?.forEach((doc) => {
      subTotal += Number(doc.total_price)
    })
    filteredData?.forEach((doc) => {
      subTotalCost += Number(doc.total_cost)
    })
    setTotal(subTotal)
    setTotalCost(subTotalCost)
  }, [filteredData])

  const handleSearch = (): void => {
    if (offset === 0) {
      getItems(search)
    }
    setOffset(0)
  }

  const clearSearch = (): void => {
    setSearch("")
    if (offset === 0) {
      getItems()
    }
    setOffset(0)
  }

  useEffect(() => {
    getSettings()
  }, [])

  useEffect(() => {
    if (rowsCount) {
      getItems(search)
    }
  }, [offset, rowsCount])

  return (
    <>
      {modal && (
        <VStack color={"blue.700"} fontWeight={"bold"} position={"absolute"} top={"100px"} borderRadius={"20px"} bg={"yellow.100"} shadow={"2xl"} w={"60%"} h={"500px"} zIndex={2} gap={5}>
          <VStack overflowY={"scroll"} w={"100%"} mt={"50px"}>
            <Table.Root w={'90%'} borderWidth={2} borderColor={'blue.700'}>
              <Table.Header>
                <Table.Row borderWidth={2} borderColor={'blue.700'}>
                  <Table.ColumnHeader color={"blue.700"} textAlign="start">Name</Table.ColumnHeader>
                  <Table.ColumnHeader color={"blue.700"} textAlign="center">Category</Table.ColumnHeader>
                  <Table.ColumnHeader color={"blue.700"} textAlign="center">Code</Table.ColumnHeader>
                  <Table.ColumnHeader color={"blue.700"} textAlign="center">Quantity</Table.ColumnHeader>
                  <Table.ColumnHeader color={"blue.700"} textAlign="center">Unit Cost</Table.ColumnHeader>
                  <Table.ColumnHeader color={"blue.700"} textAlign="center">Unit Price</Table.ColumnHeader>
                  <Table.ColumnHeader color={"blue.700"} textAlign="center">Total Price</Table.ColumnHeader>
                  <Table.ColumnHeader color={"blue.700"} textAlign="center">Total Gain</Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {content?.length > 0 ? content?.map((doc, index) => (
                  <Table.Row key={index} bg={index % 2 == 0 ? "blue.50" : "transparent"} _hover={{ bg: index % 2 == 0 ? "blue.100" : "gray.100", cursor: "pointer" }}>
                    <Table.Cell textAlign="start">{doc.name}</Table.Cell>
                    <Table.Cell textAlign="center">{doc.category}</Table.Cell>
                    <Table.Cell textAlign="center">{doc.code}</Table.Cell>
                    <Table.Cell textAlign="center">{doc.quantity}</Table.Cell>
                    <Table.Cell textAlign="center">{formatMoney(currency === Currency.USD ? doc.cost : doc.cost * rate)} {currency}</Table.Cell>
                    <Table.Cell textAlign="center">{formatMoney(currency === Currency.USD ? doc.price : doc.price * rate)} {currency}</Table.Cell>
                    <Table.Cell textAlign="center">{formatMoney(currency === Currency.USD ? doc.total_price : (doc.total_price * rate))} {currency}</Table.Cell>
                    <Table.Cell textAlign="center">{formatMoney(currency === Currency.USD ? (doc.total_price - doc.total_cost) : ((doc.total_price - doc.total_cost) * rate))} {currency}</Table.Cell>
                  </Table.Row>
                )) : (
                  <></>
                )}
              </Table.Body>
            </Table.Root>
          </VStack>
          <VStack w={"90%"}>
            <HStack w={"full"}>
              <Text mr={"auto"} fontSize={20}>Receipt Total Price:</Text>
              <Text fontSize={20}>{totalReceipt} {currency}</Text>
            </HStack>
            <HStack w={"full"}>
              <Text mr={"auto"} fontSize={20}>Receipt Total Cost:</Text>
              <Text fontSize={20}>{totalReceiptCost} {currency}</Text>
            </HStack>
            <HStack w={"full"}>
              <Text mr={"auto"} fontSize={20}>Receipt Total Gain:</Text>
              <Text fontSize={20}>{totalReceiptGain} {currency}</Text>
            </HStack>
          </VStack>
          <HStack p={5} mt={"auto"} gap={200}>
            <Button onClick={() => { setModal(false); setReceiptId(0) }} _hover={{ bg: "red.100" }} color={"red"} p={2}>
              Close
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
          <LuChartNoAxesCombined size={50} />
          <Text fontWeight={'bold'} fontSize={30} m={2}>
            Follow up
          </Text>
        </HStack>
        <HStack ml={'auto'} w={150}>
        </HStack>
      </HStack>
      <VStack m={5} w={"100%"} h={"50%"} color={"blue.700"}>
        <HStack w={"90%"}>
          <Input onKeyDown={(e) => { if (e.key === 'Enter') handleSearch() }} bg={"blue.50"} p={2} w={"100%"} borderRadius={10} focusRing={"none"} _focus={{ shadow: "sm" }} placeholder='Search by Name (Receipt-XXXX) or Date (01/2001)' _placeholder={{ color: "blue.400" }} value={search} onChange={(e) => { setSearch(e.target.value) }} />
          <Button onClick={() => { clearSearch() }} mx={2} p={5} bgColor={'blue.500'} _hover={{ bg: "blue.700" }} fontSize={15} fontWeight={"bold"} color={"white"} borderRadius={10}>
            <LuFilterX />
          </Button>
        </HStack>
        <VStack overflowY={"scroll"} w={"100%"}>
          <Table.Root w={'90%'} borderWidth={2} borderColor={'blue.700'}>
            <Table.Header>
              <Table.Row borderWidth={2} borderColor={'blue.700'}>
                <Table.ColumnHeader color={"blue.700"} textAlign="start">Name</Table.ColumnHeader>
                <Table.ColumnHeader color={"blue.700"} textAlign="center">Cost Sum</Table.ColumnHeader>
                <Table.ColumnHeader color={"blue.700"} textAlign="center">Price Sum</Table.ColumnHeader>
                <Table.ColumnHeader color={"blue.700"} textAlign="center">Gain Sum</Table.ColumnHeader>
                <Table.ColumnHeader color={"blue.700"} textAlign="center">Time stamp</Table.ColumnHeader>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {filteredData?.length && filteredData?.length > 0 ? filteredData?.map((doc, index) => (
                <Table.Row key={index} bg={receiptId === doc.id ? "yellow" : index % 2 == 0 ? "blue.50" : "transparent"} _hover={{ bg: index % 2 == 0 ? "blue.100" : "gray.100", cursor: "pointer" }} onClick={() => { setModal(true); setReceiptId(doc.id) }}>
                  <Table.Cell textAlign="start">{doc.name}</Table.Cell>
                  <Table.Cell textAlign="center">{formatMoney(currency === Currency.USD ? doc.total_cost : (doc.total_cost * rate))} {currency}</Table.Cell>
                  <Table.Cell textAlign="center">{formatMoney(currency === Currency.USD ? doc.total_price : (doc.total_price * rate))} {currency}</Table.Cell>
                  <Table.Cell textAlign="center">{formatMoney(currency === Currency.USD ? (doc.total_price - doc.total_cost) : ((doc.total_price - doc.total_cost) * rate))} {currency}</Table.Cell>
                  <Table.Cell textAlign="center">{doc.sold_at.toLocaleString()}</Table.Cell>
                </Table.Row>
              )) : (
                <></>
              )}
            </Table.Body>
          </Table.Root>
        </VStack>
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
      <HStack bg={"gray.300"} w={"90%"} h={"2px"}></HStack>
      <VStack w={"95%"} mt={"auto"}>
        <HStack w={"full"} fontSize={30} fontWeight={"bold"} color={"blue.700"}>
          <Text w={"full"}>
            Total Price:
          </Text>
          <Text w={"full"} textAlign={"end"}>
            ${formatMoney(total)}
          </Text>
          <Text w={"full"} textAlign={"end"}>
            {formatMoney(total * rate)} L.L.
          </Text>
        </HStack>
        <HStack w={"full"} fontSize={30} fontWeight={"bold"} color={"blue.700"}>
          <Text w={"full"}>
            Total Cost:
          </Text>
          <Text w={"full"} textAlign={"end"}>
            ${formatMoney(totalCost)}
          </Text>
          <Text w={"full"} textAlign={"end"}>
            {formatMoney(totalCost * rate)} L.L.
          </Text>
        </HStack>
        <HStack w={"full"} fontSize={30} fontWeight={"bold"} color={"blue.700"}>
          <Text w={"full"}>
            Total Gain:
          </Text>
          <Text w={"full"} textAlign={"end"}>
            ${formatMoney(total - totalCost)}
          </Text>
          <Text w={"full"} textAlign={"end"}>
            {formatMoney((total - totalCost) * rate)} L.L.
          </Text>
        </HStack>
      </VStack>
    </>
  )
}

export default FollowUp