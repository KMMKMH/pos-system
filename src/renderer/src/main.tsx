/* eslint-disable prettier/prettier */
import './assets/main.css'
import ReactDOM from 'react-dom/client'
import App from './App'
import { Provider } from '../../components/ui/provider'
import { ThemeProvider } from 'next-themes'
import { HashRouter, Route, Routes, Link as RouterLink } from 'react-router-dom'
import AddElement from './AddElement'
import Stock from './Stock'
import History from './History'
import { HStack, VStack, Image, Text } from '@chakra-ui/react'
import { LuArrowRight, LuChartNoAxesCombined, LuDatabase, LuDollarSign, LuHistory, LuSettings } from 'react-icons/lu'
import POSLogo from './assets/POS.png'
import Settings from './Settings'
import FollowUp from './FollowUp'

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <ThemeProvider>
    <Provider>
      <HashRouter>
        <HStack w={"100%"}>
          <VStack w={"225px"} h={"svh"} bg={"blue.700"} p={5}>
            <Image src={POSLogo} w={20} />
            <RouterLink to="/">
              <HStack w={"100%"} my={2} p={2} color={"yellow"} borderRadius={10} gapX={"35px"} focusRing={"none"} _hover={{ bg: "blue.600" }}>
                <LuDollarSign size={25} />
                <Text textWrap={"nowrap"}>Sell</Text>
                <HStack ml={"auto"}>
                  <LuArrowRight size={20} />
                </HStack>
              </HStack>
            </RouterLink>
            <RouterLink to="/history">
              <HStack w={"100%"} my={2} p={2} color={"yellow"} borderRadius={10} gapX={"35px"} focusRing={"none"} _hover={{ bg: "blue.600" }}>
                <LuHistory size={25} />
                <Text textWrap={"nowrap"}>History</Text>
                <HStack ml={"auto"}>
                  <LuArrowRight size={20} />
                </HStack>
              </HStack>
            </RouterLink>
            <RouterLink to="/stock">
              <HStack w={"100%"} my={2} p={2} color={"yellow"} borderRadius={10} gapX={"35px"} focusRing={"none"} _hover={{ bg: "blue.600" }}>
                <LuDatabase size={25} />
                <Text textWrap={"nowrap"}>Storage</Text>
                <HStack ml={"auto"}>
                  <LuArrowRight size={20} />
                </HStack>
              </HStack>
            </RouterLink>
            <RouterLink to="/settings">
              <HStack w={"100%"} my={2} p={2} color={"yellow"} borderRadius={10} gapX={"35px"} focusRing={"none"} _hover={{ bg: "blue.600" }}>
                <LuSettings size={25} />
                <Text textWrap={"nowrap"}>Settings</Text>
                <HStack ml={"auto"}>
                  <LuArrowRight size={20} />
                </HStack>
              </HStack>
            </RouterLink>
            <RouterLink to="/followup">
              <HStack w={"100%"} my={2} p={2} color={"yellow"} borderRadius={10} gapX={"35px"} focusRing={"none"} _hover={{ bg: "blue.600" }}>
                <LuChartNoAxesCombined size={25} />
                <Text textWrap={"nowrap"}>Follow up</Text>
                <HStack ml={"auto"}>
                  <LuArrowRight size={20} />
                </HStack>
              </HStack>
            </RouterLink>
          </VStack>
          <VStack w={"100%"} h={"svh"}>
            <Routes>
              <Route path='/' element={<App />} />
              <Route path='/stock' element={<Stock />} />
              <Route path='/history' element={<History />} />
              <Route path='/add' element={<AddElement />} />
              <Route path='/settings' element={<Settings />} />
              <Route path='/followup' element={<FollowUp />} />
            </Routes>
          </VStack>
        </HStack>
      </HashRouter>
    </Provider>
  </ThemeProvider>
)
