/* eslint-disable prettier/prettier */
import { HStack, VStack, Text, Table, Input, NativeSelect, Button } from '@chakra-ui/react'
import { LuEye, LuEyeClosed, LuSettings } from 'react-icons/lu'
import { useEffect, useState } from 'react'
import { Currency, UserSettingsValues, type UserSettings } from './types'

function Settings(): JSX.Element {
  const [values, setValues] = useState<UserSettingsValues>({
    exchange: '',
    currency: Currency.USD,
    rows: 0,
    password: ""
  })
  const [passwordModal, setPasswordModal] = useState<boolean>(true)
  const [password, setPassword] = useState<string>("")
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [hashedPassword, setHashedPassword] = useState<string>("")
  const [hashed, setHashed] = useState<boolean>(true)
  const [settingPassHashed, setSettingPassHashed] = useState<boolean>(true)
  const [success, setSuccess] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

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
      } else {
        setPasswordError("Incorrect password!")
        setTimeout(() => {
          setPasswordError(null)
        }, 1000)
        return
      }
    } catch (error) {
      console.error('SETTINGS ERROR:', error)
    }
  }

  const getSettings = async (): Promise<void> => {
    try {
      const { ipcRenderer } = window.require('electron')
      const fetchedSettings: UserSettings[] = await ipcRenderer.invoke('db:get-settings')
      if (fetchedSettings.length > 0) {
        setValues({
          exchange: String(fetchedSettings[0].exchange_rate ?? ''),
          currency: String(fetchedSettings[0].currency_type ?? ''),
          rows: fetchedSettings[0].rows_per_page ?? 0,
          password: ""
        })
        setHashedPassword(fetchedSettings[0].password ?? "")
      }
    } catch (error) {
      console.error('SETTINGS ERROR:', error)
    }
  }

  useEffect(() => {
    getSettings()
    handleAuthentication()
  }, [])

  const handleChange = (place: 'exchange' | 'currency' | 'password' | 'rows', value: string | Currency): void => {
    setValues((prev) => ({
      ...prev,
      [place]: value
    }))
  }

  const handleSave = async (): Promise<void> => {
    try {
      if (passwordModal) {
        return
      }

      const { ipcRenderer } = window.require('electron')
      const data: UserSettings = {
        id: 1,
        currency_type: values["currency"] as Currency,
        exchange_rate: Number(values["exchange"]),
        rows_per_page: values["rows"],
        password: values["password"] ?? null
      }

      if (values["password"] && values["password"].length < 8) {
        setSuccess(null)
        setError("Password must have atleast 8 letters")
        setTimeout(() => {
          setSuccess(null)
          setError(null)
        }, 1000)
        return
      }

      if (data.exchange_rate === 0) {
        setSuccess(null)
        setError("Exchange rate cannot be 0")
        setTimeout(() => {
          setSuccess(null)
          setError(null)
        }, 1000)
        return
      }

      const res = await ipcRenderer.invoke('db:update-settings', data)
      if (res.success) {
        setError(null)
        setSuccess("Settings saved!")
        setTimeout(() => {
          setSuccess(null)
          setError(null)
        }, 1000)
      } else {
        setSuccess(null)
        setError("Error saving settings!")
        setTimeout(() => {
          setSuccess(null)
          setError(null)
        }, 1000)
      }
    } catch (error) {
      console.error('SETTINGS ERROR:', error)
    }
  }

  const valueInput = (place: 'exchange' | 'currency' | 'password' | 'rows'): JSX.Element => {
    switch (place) {
      case 'exchange':
        return (
          <Input
            textAlign="center"
            bg="blue.100"
            p={2}
            w="30%"
            borderRadius={10}
            focusRing="none"
            _focus={{ shadow: 'sm' }}
            placeholder="Value"
            _placeholder={{ color: 'blue.400' }}
            value={values.exchange}
            onChange={(e) => handleChange('exchange', e.target.value)}
          />
        )

      case 'rows':
        return (
          <Input
            textAlign="center"
            bg="blue.100"
            p={2}
            w="30%"
            borderRadius={10}
            focusRing="none"
            _focus={{ shadow: 'sm' }}
            placeholder="Value"
            _placeholder={{ color: 'blue.400' }}
            value={values.rows}
            onChange={(e) => handleChange('rows', e.target.value)}
          />
        )

      case 'currency':
        return (
          <NativeSelect.Root
            ml={"auto"}
            w="30%"
            bg="blue.100"
            borderRadius="10px"
          >
            <NativeSelect.Field
              padding={2}
              focusRing={"none"}
              value={values.currency}
              onChange={(e) => handleChange('currency', e.target.value as Currency)}
            >
              {Object.values(Currency).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </NativeSelect.Field>
            <NativeSelect.Indicator />
          </NativeSelect.Root>
        )

      case 'password':
        return (
          <HStack w="50%" ml={"auto"}>
            <Input
              textAlign="center"
              bg="blue.100"
              p={2}
              borderRadius={10}
              focusRing="none"
              _focus={{ shadow: 'sm' }}
              placeholder="Value"
              _placeholder={{ color: 'blue.400' }}
              value={values.password}
              type={settingPassHashed ? "password" : "text"}
              onChange={(e) => handleChange('password', e.target.value)}
            />
            <Button onClick={() => { setSettingPassHashed(!settingPassHashed) }} p={1} bgColor={settingPassHashed ? 'blue.500' : 'blue.700'} fontSize={12} fontWeight={"bold"} color={"white"} borderRadius={10}>
              {settingPassHashed ? (
                <LuEyeClosed />
              ) : (
                <LuEye />
              )}
            </Button>
          </HStack>
        )


      default:
        return <Text>Unknown setting</Text>
    }
  }

  const rows = [
    { label: 'Exchange Rate', type: 'exchange' as const },
    { label: 'Rows Per Page', type: 'rows' as const },
    { label: 'Currency Type', type: 'currency' as const },
    { label: 'Password', type: 'password' as const }
  ]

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
      <HStack h={75} w="100%" color="blue.700">
        <HStack m="auto">
          <LuSettings size={50} />
          <Text fontWeight="bold" fontSize={30} m={2}>
            Settings
          </Text>
        </HStack>
      </HStack>
      <VStack m={5} w="100%" h="65%" color="blue.700">
        <VStack overflowY="scroll" w="70%">
          <Table.Root w="90%" borderWidth={2} borderColor="blue.700">
            <Table.Header>
              <Table.Row borderWidth={2} borderColor="blue.700">
                <Table.ColumnHeader color="blue.700" textAlign="start">
                  Setting
                </Table.ColumnHeader>
                <Table.ColumnHeader color="blue.700" textAlign="end">
                  Value
                </Table.ColumnHeader>
              </Table.Row>
            </Table.Header>

            <Table.Body>
              {rows.map((row, index) => (
                <Table.Row key={row.type} bg={index % 2 === 0 ? 'blue.50' : 'transparent'}>
                  <Table.Cell textAlign="start">{row.label}</Table.Cell>
                  <Table.Cell textAlign="end">{valueInput(row.type)}</Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        </VStack>
      </VStack>
      <HStack h={"100px"}>
        {success && <Text color={"green"} bg={"green.200"} p={3} borderRadius={10}>{success}</Text>}
        {error && <Text color={"red"} bg={"red.200"} p={3} borderRadius={10}>{error}</Text>}
      </HStack>
      <HStack w={"full"}>
        <Button mx={"auto"} onClick={handleSave} p={10} bgColor={'green.500'} fontSize={20} fontWeight={"bold"} color={"white"} borderRadius={10}>
          Save
        </Button>
      </HStack>
      <HStack bg="gray.300" w="90%" h="2px" mb={2}></HStack>
      <HStack mt="auto" mx="auto" mb={5} fontSize={20} fontWeight="bold" gap={200} color="blue.700">
        <Text>Copyright (c) 2025 Coftech Services. All rights reserved</Text>
      </HStack>
    </>
  )
}

export default Settings
